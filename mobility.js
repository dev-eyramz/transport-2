module.exports = function registerMobility({
  api, H, ROLE, PERM, q, one, run, db, E, validDate, validDateTime,
  toPesewas, ghs, encryptSetting, decryptSetting, verifyGhanaCard, audit,
  scope, now, systemProviderSettings
}) {
  const P = ROLE('passenger');
  const insurer = ROLE('insurer');
  const privateDriver = ROLE('private_driver');
  const normalize = value => String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  const safetyProfile = (row, includeCard = false) => row?.date_of_birth ? ({
    dateOfBirth: row.date_of_birth,
    ghanaCardNumber: includeCard ? decryptSetting(row.ghana_card_encrypted) : undefined,
    ghanaCardVerified: !!row.ghana_card_verified,
    nextOfKinName: row.next_of_kin_name,
    nextOfKinPhone: row.next_of_kin_phone,
    nextOfKinRelationship: row.next_of_kin_relationship,
    updatedAt: row.updated_at
  }) : null;
  const productPublic = product => ({
    id: product.id,
    insurerId: product.insurer_id,
    insurer: product.insurer_name,
    name: product.name,
    description: product.description,
    coverageSummary: product.coverage_summary,
    premiumGhs: ghs(product.premium_pesewas),
    status: product.status
  });
  const productQuery = (where, ...args) => q(`select p.*,u.name insurer_name from insurance_products p join users u on u.id=p.insurer_id ${where} order by p.name,p.id`, ...args);

  api.get('/me/safety-profile', P, H(req => safetyProfile(
    one('select * from passenger_safety_profiles where passenger_id=?', req.u.id), true
  )));
  api.put('/me/safety-profile', P, H(async req => {
    const dateOfBirth = String(req.body.dateOfBirth || '');
    const cardNumber = String(req.body.ghanaCardNumber || '').trim().toUpperCase();
    const nextOfKinName = String(req.body.nextOfKinName || '').trim();
    const nextOfKinPhone = String(req.body.nextOfKinPhone || '').trim();
    const nextOfKinRelationship = String(req.body.nextOfKinRelationship || '').trim();
    const existing = one('select * from passenger_safety_profiles where passenger_id=?', req.u.id);
    if (!validDate(dateOfBirth) || dateOfBirth >= new Date().toISOString().slice(0, 10)) E(400, 'Enter a valid date of birth in the past');
    if (!nextOfKinName || nextOfKinName.length > 100 || !/^\+?\d{9,15}$/.test(nextOfKinPhone.replace(/[ -]/g, '')) || !nextOfKinRelationship || nextOfKinRelationship.length > 60) {
      E(400, 'Enter a next-of-kin name, valid phone number, and relationship');
    }
    if (cardNumber && !/^GHA-\d{9}-\d$/.test(cardNumber)) E(400, 'Enter a valid Ghana Card number');
    if (!existing && !cardNumber) E(400, 'Ghana Card number is required');
    let encryptedCard = existing?.ghana_card_encrypted || null;
    let verified = existing?.ghana_card_verified || 0;
    if (cardNumber) {
      await verifyGhanaCard(cardNumber, req.u.name, req.u.phone);
      encryptedCard = encryptSetting(cardNumber);
      verified = 1;
    }
    const updatedAt = new Date().toISOString();
    run(`insert into passenger_safety_profiles(passenger_id,date_of_birth,ghana_card_encrypted,ghana_card_verified,next_of_kin_name,next_of_kin_phone,next_of_kin_relationship,updated_at)
      values(?,?,?,?,?,?,?,?) on conflict(passenger_id) do update set date_of_birth=excluded.date_of_birth,ghana_card_encrypted=excluded.ghana_card_encrypted,ghana_card_verified=excluded.ghana_card_verified,next_of_kin_name=excluded.next_of_kin_name,next_of_kin_phone=excluded.next_of_kin_phone,next_of_kin_relationship=excluded.next_of_kin_relationship,updated_at=excluded.updated_at`,
    req.u.id, dateOfBirth, encryptedCard, verified, nextOfKinName, nextOfKinPhone, nextOfKinRelationship, updatedAt);
    audit(req.u.id, 'passenger.safety.update', 'passenger_safety_profile', req.u.id, { ghanaCardVerified: !!verified });
    return safetyProfile(one('select * from passenger_safety_profiles where passenger_id=?', req.u.id), true);
  }));

  const safetyRows = rows => rows.map(row => ({
    passengerId: row.passenger_id,
    passenger: row.passenger_name,
    phone: row.passenger_phone,
    bookingRef: row.ref,
    route: row.route_name,
    travelDate: row.travel_date,
    seats: row.seats,
    profile: safetyProfile(row, true)
  }));
  api.get('/drivers/me/safety-passengers', ROLE('driver'), PERM('passenger.safety.read', 'driver'), H(req => {
    const rows = q(`select distinct b.passenger_id,u.name passenger_name,u.phone passenger_phone,b.ref,r.name route_name,b.date travel_date,b.seats,p.*
      from assignments a join trips t on t.id=a.trip_id join bookings b on b.id=a.booking_id
      join users u on u.id=b.passenger_id join routes r on r.id=b.route_id
      left join passenger_safety_profiles p on p.passenger_id=b.passenger_id
      where t.driver_id=? and a.status in('Reserved','Confirmed','Boarded')
      order by b.date,b.ref`, req.u.id);
    audit(req.u.id, 'passenger.safety.read', 'assigned_passengers', rows.length);
    return safetyRows(rows);
  }));
  api.get('/manager/safety-passengers', ROLE('manager', 'accountant'), PERM('passenger.safety.read', 'manager', 'accountant'), H(req => {
    const routeIds = scope(req.u);
    if (!routeIds.length) return [];
    const rows = q(`select distinct b.passenger_id,u.name passenger_name,u.phone passenger_phone,b.ref,r.name route_name,b.date travel_date,b.seats,p.*
      from bookings b join users u on u.id=b.passenger_id join routes r on r.id=b.route_id
      left join passenger_safety_profiles p on p.passenger_id=b.passenger_id
      where b.route_id in(${routeIds.map(Number).filter(Number.isSafeInteger).join(',') || 0})
      order by b.date desc,b.ref`);
    audit(req.u.id, 'passenger.safety.read', 'scoped_passengers', rows.length);
    return safetyRows(rows);
  }));

  api.get('/insurance/products', H(req => {
    if (req.u.role === 'insurer') return productQuery('where p.insurer_id=? and p.status!=\'Archived\'', req.u.id).map(productPublic);
    return productQuery("where p.status='Published'").map(productPublic);
  }));
  api.post('/insurer/products', insurer, PERM('insurance.products.manage', 'insurer'), H(req => {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    const coverageSummary = String(req.body.coverageSummary || '').trim();
    const premiumGhs = String(req.body.premiumGhs ?? '');
    const status = String(req.body.status || 'Draft');
    if (!name || name.length > 100 || description.length > 1000 || !coverageSummary || coverageSummary.length > 500 || !/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(premiumGhs)) E(400, 'Enter a product name, coverage summary, and valid premium');
    if (!['Draft', 'Published'].includes(status)) E(400, 'Product status must be Draft or Published');
    const premium = toPesewas(premiumGhs);
    if (premium <= 0 || premium > 10000000) E(400, 'Premium must be greater than zero and no more than GHS 100,000');
    const timestamp = new Date().toISOString();
    const id = run('insert into insurance_products(insurer_id,name,description,coverage_summary,premium_pesewas,status,created_at,updated_at) values(?,?,?,?,?,?,?,?)',
      req.u.id, name, description, coverageSummary, premium, status, timestamp, timestamp).lastInsertRowid;
    audit(req.u.id, 'insurance.product.create', 'insurance_product', id, { name, premiumPesewas: premium, status });
    return productPublic(one('select p.*,u.name insurer_name from insurance_products p join users u on u.id=p.insurer_id where p.id=?', id));
  }));
  api.patch('/insurer/products/:id', insurer, PERM('insurance.products.manage', 'insurer'), H(req => {
    const product = one('select * from insurance_products where id=? and insurer_id=?', req.params.id, req.u.id);
    if (!product) E(404, 'Insurance product not found');
    const name = String(req.body.name ?? product.name).trim();
    const description = String(req.body.description ?? product.description).trim();
    const coverageSummary = String(req.body.coverageSummary ?? product.coverage_summary).trim();
    const premiumGhs = String(req.body.premiumGhs ?? ghs(product.premium_pesewas));
    const status = String(req.body.status ?? product.status);
    if (!name || name.length > 100 || description.length > 1000 || !coverageSummary || coverageSummary.length > 500 || !/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(premiumGhs)) E(400, 'Enter a product name, coverage summary, and valid premium');
    if (!['Draft', 'Published', 'Archived'].includes(status)) E(400, 'Choose Draft, Published, or Archived');
    const premium = toPesewas(premiumGhs);
    if (premium <= 0 || premium > 10000000) E(400, 'Premium must be greater than zero and no more than GHS 100,000');
    run('update insurance_products set name=?,description=?,coverage_summary=?,premium_pesewas=?,status=?,updated_at=? where id=?',
      name, description, coverageSummary, premium, status, new Date().toISOString(), product.id);
    audit(req.u.id, 'insurance.product.update', 'insurance_product', product.id, { status, premiumPesewas: premium });
    return productPublic(one('select p.*,u.name insurer_name from insurance_products p join users u on u.id=p.insurer_id where p.id=?', product.id));
  }));

  const insuranceSetting = (routeId, date) => one(`select p.id,p.insurer_id,p.status,s.route_id,s.travel_date,s.required,p.name,p.description,p.coverage_summary,p.premium_pesewas,u.name insurer_name
    from trip_insurance_settings s join insurance_products p on p.id=s.product_id join users u on u.id=p.insurer_id
    where s.route_id=? and s.travel_date=?`, routeId, date);
  const publishedProducts = () => productQuery("where p.status='Published'").map(productPublic);
  const insuranceForBooking = (routeId, date, productId) => {
    const setting = insuranceSetting(routeId, date);
    if (setting?.required) {
      if (productId && Number(productId) !== setting.id) E(400, 'This trip requires the insurance product selected by the station');
      return setting;
    }
    if (!productId) return null;
    const allowedProduct = setting
      ? one("select p.*,u.name insurer_name from insurance_products p join users u on u.id=p.insurer_id where p.id=? and p.status='Published' and p.id=?", productId, setting.id)
      : one("select p.*,u.name insurer_name from insurance_products p join users u on u.id=p.insurer_id where p.id=? and p.status='Published'", productId);
    if (!allowedProduct) E(400, 'Choose an available insurance product for this trip');
    return allowedProduct;
  };
  api.get('/insurance/options', H(req => {
    const routeId = Number(req.query.routeId), date = String(req.query.date || '');
    if (!Number.isSafeInteger(routeId) || !validDate(date) || !one('select 1 x from routes where id=? and published=1', routeId)) E(400, 'Choose a published route and travel date');
    const setting = insuranceSetting(routeId, date);
    if (setting?.required) return { required: true, product: productPublic(setting), products: [productPublic(setting)] };
    const products = setting?.status === 'Published'
      ? [productPublic(setting)]
      : publishedProducts();
    return { required: false, product: setting?.status === 'Published' ? productPublic(setting) : null, products };
  }));
  api.get('/manager/insurance-settings', ROLE('manager'), PERM('insurance.manage', 'manager'), H(req => {
    const routeIds = scope(req.u);
    if (!routeIds.length) return [];
    return q(`select s.route_id,r.name route,s.travel_date,s.product_id,p.name product,p.premium_pesewas,s.required,u.name configured_by,s.updated_at
      from trip_insurance_settings s join routes r on r.id=s.route_id join insurance_products p on p.id=s.product_id
      join users u on u.id=s.configured_by where s.route_id in(${routeIds.map(Number).filter(Number.isSafeInteger).join(',') || 0})
      order by s.travel_date desc,r.name`);
  }));
  api.put('/manager/insurance-settings', ROLE('manager'), PERM('insurance.manage', 'manager'), H(req => {
    const routeId = Number(req.body.routeId), date = String(req.body.date || ''), productId = Number(req.body.productId);
    const required = req.body.required === true || req.body.required === 1;
    if (!Number.isSafeInteger(routeId) || !validDate(date) || !Number.isSafeInteger(productId)) E(400, 'Choose a route, travel date, and published insurance product');
    if (!scope(req.u).includes(routeId)) E(403, 'Route is outside your station scope');
    if (date < new Date().toISOString().slice(0, 10)) E(400, 'Insurance settings cannot be applied to a past trip');
    if (!one("select 1 x from insurance_products where id=? and status='Published'", productId)) E(400, 'Choose a published insurance product');
    run(`insert into trip_insurance_settings(route_id,travel_date,product_id,required,configured_by,updated_at) values(?,?,?,?,?,?)
      on conflict(route_id,travel_date) do update set product_id=excluded.product_id,required=excluded.required,configured_by=excluded.configured_by,updated_at=excluded.updated_at`,
    routeId, date, productId, Number(required), req.u.id, new Date().toISOString());
    audit(req.u.id, 'insurance.trip.configure', 'route', routeId, { date, productId, required });
    return { ok: 1 };
  }));
  api.delete('/manager/insurance-settings', ROLE('manager'), PERM('insurance.manage', 'manager'), H(req => {
    const routeId = Number(req.body.routeId), date = String(req.body.date || '');
    if (!Number.isSafeInteger(routeId) || !validDate(date)) E(400, 'Choose a route and travel date');
    if (!scope(req.u).includes(routeId)) E(403, 'Route is outside your station scope');
    run('delete from trip_insurance_settings where route_id=? and travel_date=?', routeId, date);
    audit(req.u.id, 'insurance.trip.clear', 'route', routeId, { date });
    return { ok: 1 };
  }));

  api.get('/admin/private-drivers', ROLE('admin'), H(() => q(`select u.id,u.name,u.phone,p.vehicle_registration,p.vehicle_type,p.capacity,p.verified,p.updated_at
    from users u left join private_driver_profiles p on p.driver_id=u.id where u.role='private_driver' order by u.name`)));
  api.post('/admin/private-drivers/:id/verify', ROLE('admin'), H(req => {
    const id = Number(req.params.id);
    if (!one("select 1 x from users where id=? and role='private_driver'", id)) E(404, 'Private driver not found');
    if (!one('select 1 x from private_driver_profiles where driver_id=?', id)) E(409, 'Private driver must submit their profile before verification');
    run('update private_driver_profiles set verified=1,updated_at=? where driver_id=?', new Date().toISOString(), id);
    audit(req.u.id, 'private_driver.verify', 'user', id);
    return { ok: 1 };
  }));
  api.post('/private-drivers/me/profile', privateDriver, PERM('private_rides.manage', 'private_driver'), H(req => {
    const vehicleRegistration = String(req.body.vehicleRegistration || '').trim().toUpperCase();
    const vehicleType = String(req.body.vehicleType || '').trim();
    const capacity = Number(req.body.capacity);
    if (!/^[A-Z0-9 -]{2,20}$/.test(vehicleRegistration) || !vehicleType || vehicleType.length > 60 || !Number.isSafeInteger(capacity) || capacity < 1 || capacity > 20) {
      E(400, 'Enter a valid vehicle registration, vehicle type, and passenger capacity (1-20)');
    }
    run(`insert into private_driver_profiles(driver_id,vehicle_registration,vehicle_type,capacity,verified,updated_at) values(?,?,?,?,0,?)
      on conflict(driver_id) do update set vehicle_registration=excluded.vehicle_registration,vehicle_type=excluded.vehicle_type,capacity=excluded.capacity,verified=0,updated_at=excluded.updated_at`,
    req.u.id, vehicleRegistration, vehicleType, capacity, new Date().toISOString());
    audit(req.u.id, 'private_driver.profile.update', 'user', req.u.id);
    return { ok: 1, verified: false };
  }));
  api.get('/private-drivers/me/profile', privateDriver, H(req => {
    const profile = one('select * from private_driver_profiles where driver_id=?', req.u.id);
    return profile ? { vehicleRegistration: profile.vehicle_registration, vehicleType: profile.vehicle_type, capacity: profile.capacity, verified: !!profile.verified } : null;
  }));
  api.post('/private-rides', privateDriver, PERM('private_rides.manage', 'private_driver'), H(req => {
    const profile = one('select * from private_driver_profiles where driver_id=? and verified=1', req.u.id);
    if (!profile) E(403, 'Complete your private-driver profile and wait for platform verification before publishing rides');
    const origin = String(req.body.origin || '').trim(), destination = String(req.body.destination || '').trim();
    const stops = Array.isArray(req.body.routeStops) ? req.body.routeStops.map(value => String(value || '').trim()).filter(Boolean) : [];
    const departureAt = String(req.body.departureAt || '');
    const seats = Number(req.body.seats), fareGhs = String(req.body.fareGhs ?? '');
    const latitude = Number(req.body.latitude), longitude = Number(req.body.longitude);
    if (!origin || origin.length > 100 || !destination || destination.length > 100 || stops.length < 2 || stops.length > 20 || normalize(stops[0]) !== normalize(origin) || normalize(stops[stops.length - 1]) !== normalize(destination) || stops.some(stop => stop.length > 100)) {
      E(400, 'Enter an origin, destination, and ordered route stops beginning at the origin and ending at the destination');
    }
    if (!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(departureAt) || !validDateTime(departureAt.slice(0, 10), departureAt.slice(11))) E(400, 'Enter a valid departure date and time');
    if (departureAt <= now()) E(400, 'Departure must be in the future');
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) E(400, 'Set a valid pickup location so nearby passengers can find this ride');
    if (!Number.isSafeInteger(seats) || seats < 1 || seats > profile.capacity || !/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(fareGhs)) E(400, 'Enter valid available seats and a fare per seat');
    const farePesewas = toPesewas(fareGhs);
    if (farePesewas <= 0 || farePesewas > 10000000) E(400, 'Fare must be greater than zero and no more than GHS 100,000');
    const id = run('insert into private_ride_offers(driver_id,origin,destination,route_stops,origin_latitude,origin_longitude,departure_at,seats,fare_pesewas,created_at) values(?,?,?,?,?,?,?,?,?,?)',
      req.u.id, origin, destination, JSON.stringify(stops), latitude, longitude, departureAt, seats, farePesewas, new Date().toISOString()).lastInsertRowid;
    audit(req.u.id, 'private_ride.publish', 'private_ride_offer', id, { departureAt, seats });
    return { id };
  }));
  api.get('/private-rides', P, H(req => {
    const hasLocation = req.query.latitude !== undefined || req.query.longitude !== undefined;
    const latitude = Number(req.query.latitude), longitude = Number(req.query.longitude);
    if (hasLocation && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180)) E(400, 'Provide valid latitude and longitude');
    return q(`select o.id,o.origin,o.destination,o.route_stops,o.origin_latitude,o.origin_longitude,o.departure_at,o.seats,o.fare_pesewas,u.name driver,p.vehicle_type,p.vehicle_registration,
      (select coalesce(sum(r.seats),0) from private_ride_requests r where r.offer_id=o.id and r.status='Accepted') booked_seats
    from private_ride_offers o join users u on u.id=o.driver_id join private_driver_profiles p on p.driver_id=o.driver_id
    where o.status='Published' and p.verified=1 and u.deleted_at is null and o.departure_at>? order by o.departure_at,o.id`, now())
      .map(offer => {
        const latitudeDelta = (offer.origin_latitude - latitude) * Math.PI / 180;
        const longitudeDelta = (offer.origin_longitude - longitude) * Math.PI / 180;
        const a = Math.sin(latitudeDelta / 2) ** 2 + Math.cos(latitude * Math.PI / 180) * Math.cos(offer.origin_latitude * Math.PI / 180) * Math.sin(longitudeDelta / 2) ** 2;
        const distanceKm = hasLocation ? 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) : null;
        return { ...offer, route_stops: JSON.parse(offer.route_stops), seats_available: offer.seats - offer.booked_seats, fare: `GHS ${ghs(offer.fare_pesewas)}`, distanceKm };
      })
      .filter(offer => offer.seats_available > 0 && (!hasLocation || offer.distanceKm <= 25));
  }));
  api.post('/private-rides/:id/requests', P, H(req => {
    const offer = one(`select o.*,p.verified from private_ride_offers o join private_driver_profiles p on p.driver_id=o.driver_id
      where o.id=? and o.status='Published' and p.verified=1 and o.departure_at>?`, req.params.id, now());
    if (!offer) E(404, 'Private ride is not available');
    const pickup = String(req.body.pickup || '').trim(), destination = String(req.body.destination || '').trim();
    const seats = Number(req.body.seats), stops = JSON.parse(offer.route_stops);
    if (!pickup || pickup.length > 100 || !destination || destination.length > 100 || !Number.isSafeInteger(seats) || seats < 1 || seats > offer.seats) E(400, 'Enter pickup, destination, and a valid seat count');
    const pickupIndex = stops.findIndex(stop => normalize(stop) === normalize(pickup));
    const destinationIndex = stops.findIndex(stop => normalize(stop) === normalize(destination));
    const onRoute = pickupIndex >= 0 && destinationIndex > pickupIndex;
    if (onRoute) {
      const booked = one("select coalesce(sum(seats),0) n from private_ride_requests where offer_id=? and status='Accepted'", offer.id).n;
      if (booked + seats > offer.seats) E(409, 'Not enough seats remain on this private ride');
    }
    const status = onRoute ? 'Accepted' : 'PendingDriverAcceptance';
    const id = run('insert into private_ride_requests(offer_id,passenger_id,pickup,destination,seats,status,created_at) values(?,?,?,?,?,?,?)',
      offer.id, req.u.id, pickup, destination, seats, status, new Date().toISOString()).lastInsertRowid;
    audit(req.u.id, 'private_ride.request', 'private_ride_request', id, { offerId: offer.id, status });
    if (status === 'Accepted') ensurePrivateSettlement(id);
    return { id, status, fare: `GHS ${ghs(offer.fare_pesewas * seats)}` };
  }));
  api.get('/private-rides/requests', P, H(req => q(`select r.id,r.pickup,r.destination,r.seats,r.status,r.created_at,o.departure_at,o.origin,o.destination route_destination,o.fare_pesewas,u.name driver
    from private_ride_requests r join private_ride_offers o on o.id=r.offer_id join users u on u.id=o.driver_id
    where r.passenger_id=? order by r.created_at desc`, req.u.id).map(row => ({ ...row, fare: `GHS ${ghs(row.fare_pesewas * row.seats)}` }))));
  api.get('/private-rides/mine', privateDriver, H(req => q(`select o.*,p.verified,p.vehicle_registration,p.vehicle_type,
      (select coalesce(sum(r.seats),0) from private_ride_requests r where r.offer_id=o.id and r.status='Accepted') booked_seats
    from private_ride_offers o join private_driver_profiles p on p.driver_id=o.driver_id where o.driver_id=? order by o.departure_at desc`, req.u.id)
    .map(offer => ({ ...offer, route_stops: JSON.parse(offer.route_stops), requests: q(`select r.id,r.pickup,r.destination,r.seats,r.status,r.created_at,u.name passenger,u.phone
      from private_ride_requests r join users u on u.id=r.passenger_id where r.offer_id=? order by r.created_at`, offer.id) }))));
  api.post('/private-rides/requests/:id/accept', privateDriver, PERM('private_rides.manage', 'private_driver'), H(req => {
    const request = one(`select r.*,o.driver_id,o.seats offer_seats,o.status offer_status from private_ride_requests r
      join private_ride_offers o on o.id=r.offer_id where r.id=?`, req.params.id);
    if (!request || request.driver_id !== req.u.id) E(404, 'Ride request not found');
    if (request.status !== 'PendingDriverAcceptance' || request.offer_status !== 'Published') E(409, 'This ride request cannot be accepted');
    const booked = one("select coalesce(sum(seats),0) n from private_ride_requests where offer_id=? and status='Accepted'", request.offer_id).n;
    if (booked + request.seats > request.offer_seats) E(409, 'Not enough seats remain on this private ride');
    run("update private_ride_requests set status='Accepted' where id=?", request.id);
    audit(req.u.id, 'private_ride.request.accept', 'private_ride_request', request.id);
    ensurePrivateSettlement(request.id);
    return { ok: 1 };
  }));
  api.post('/private-rides/requests/:id/reject', privateDriver, PERM('private_rides.manage', 'private_driver'), H(req => {
    const request = one(`select r.id,r.status,o.driver_id from private_ride_requests r join private_ride_offers o on o.id=r.offer_id where r.id=?`, req.params.id);
    if (!request || request.driver_id !== req.u.id) E(404, 'Ride request not found');
    if (request.status !== 'PendingDriverAcceptance') E(409, 'Only pending off-route requests can be rejected');
    run("update private_ride_requests set status='Rejected' where id=?", request.id);
    audit(req.u.id, 'private_ride.request.reject', 'private_ride_request', request.id);
    return { ok: 1 };
  }));

  const ensurePrivateSettlement = (requestId) => {
    const request = one(`select r.*,o.driver_id,o.fare_pesewas
      from private_ride_requests r join private_ride_offers o on o.id=r.offer_id
      where r.id=? and r.status='Accepted'`, requestId);
    if (!request) return null;
    return run(`insert into private_ride_settlements(request_id,offer_id,driver_id,passenger_id,amount_pesewas,status,payment_method,created_at,updated_at)
      values(?,?,?,?,?,'Pending','Direct',?,?)
      on conflict(request_id) do nothing`,
      request.id, request.offer_id, request.driver_id, request.passenger_id,
      request.fare_pesewas * request.seats, new Date().toISOString(), new Date().toISOString()).lastInsertRowid;
  };
  api.get('/private-rides/settlements', P, H(req => q(`select s.*,o.origin,o.destination,u.name driver
    from private_ride_settlements s join private_ride_offers o on o.id=s.offer_id
    join users u on u.id=s.driver_id where s.passenger_id=? order by s.created_at desc`, req.u.id)));
  api.get('/private-drivers/me/settlements', privateDriver, PERM('private_rides.manage', 'private_driver'), H(req =>
    q(`select s.*,o.origin,o.destination,u.name passenger
      from private_ride_settlements s join private_ride_offers o on o.id=s.offer_id
      join users u on u.id=s.passenger_id where s.driver_id=? order by s.created_at desc`, req.u.id)
  ));
  api.post('/private-drivers/settlements/:id/pay', privateDriver, PERM('private_rides.manage', 'private_driver'), H(req => {
    const settlement = one('select * from private_ride_settlements where id=? and driver_id=?', req.params.id, req.u.id);
    if (!settlement) E(404, 'Settlement not found');
    if (!['Pending'].includes(settlement.status)) E(409, 'This settlement cannot be marked paid');
    const reference = String(req.body.paymentReference || '').trim();
    if (reference.length > 100) E(400, 'Payment reference is too long');
    const method = String(req.body.paymentMethod || 'Direct').trim();
    if (!method || method.length > 40) E(400, 'Enter a valid direct payment method');
    run("update private_ride_settlements set status='Paid',payment_method=?,payment_reference=?,recorded_by=?,updated_at=? where id=?",
      method, reference || null, req.u.id, new Date().toISOString(), settlement.id);
    audit(req.u.id, 'private_ride.settlement.paid', 'private_ride_settlement', settlement.id, { method, reference });
    return one('select * from private_ride_settlements where id=?', settlement.id);
  }));
  api.post('/private-drivers/settlements/:id/settle', privateDriver, PERM('private_rides.manage', 'private_driver'), H(req => {
    const settlement = one('select * from private_ride_settlements where id=? and driver_id=?', req.params.id, req.u.id);
    if (!settlement) E(404, 'Settlement not found');
    if (settlement.status !== 'Paid') E(409, 'Payment must be recorded before settlement');
    const timestamp = new Date().toISOString();
    run("update private_ride_settlements set status='Settled',recorded_by=?,updated_at=?,settled_at=? where id=?",
      req.u.id, timestamp, timestamp, settlement.id);
    audit(req.u.id, 'private_ride.settlement.complete', 'private_ride_settlement', settlement.id);
    return one('select * from private_ride_settlements where id=?', settlement.id);
  }));
  api.post('/private-rides/settlements/:id/dispute', P, H(req => {
    const settlement = one('select * from private_ride_settlements where id=? and passenger_id=?', req.params.id, req.u.id);
    if (!settlement) E(404, 'Settlement not found');
    if (!['Pending', 'Paid'].includes(settlement.status)) E(409, 'This settlement cannot be disputed');
    const reason = String(req.body.reason || '').trim();
    if (!reason || reason.length > 500) E(400, 'Enter a dispute reason');
    run("update private_ride_settlements set status='Disputed',updated_at=? where id=?", new Date().toISOString(), settlement.id);
    audit(req.u.id, 'private_ride.settlement.dispute', 'private_ride_settlement', settlement.id, { reason });
    return one('select * from private_ride_settlements where id=?', settlement.id);
  }));

  const queueInsuranceFulfillment = (bookingId) => {
    const booking = one(`select b.id,b.insurance_product_id,b.insurance_insurer_id,p.name product_name,p.coverage_summary,p.premium_pesewas
      from bookings b left join insurance_products p on p.id=b.insurance_product_id
      where b.id=?`, bookingId);
    if (!booking?.insurance_product_id || !booking.insurance_insurer_id) return null;
    const timestamp = new Date().toISOString();
    run(`insert into insurance_booking_fulfillments(booking_id,insurer_id,product_id,status,payload_json,created_at,updated_at)
      values(?,?,?,'Pending',?,?,?)
      on conflict(booking_id) do nothing`,
      booking.id, booking.insurance_insurer_id, booking.insurance_product_id,
      JSON.stringify({ bookingId, productName: booking.product_name, coverageSummary: booking.coverage_summary, premiumPesewas: booking.premium_pesewas }),
      timestamp, timestamp);
    audit(booking.insurance_insurer_id, 'insurance.fulfillment.queued', 'booking', booking.id, { productId: booking.insurance_product_id });
    return one('select * from insurance_booking_fulfillments where booking_id=?', booking.id);
  };
  api.get('/insurer/fulfillments', insurer, PERM('insurance.products.manage', 'insurer'), H(req =>
    q(`select f.*,b.ref booking_ref,b.passenger_id,b.date,b.arrival,b.seats,u.name passenger,p.name product
      from insurance_booking_fulfillments f join bookings b on b.id=f.booking_id
      join users u on u.id=b.passenger_id join insurance_products p on p.id=f.product_id
      where f.insurer_id=? order by f.created_at desc`, req.u.id)
  ));
  api.post('/insurer/fulfillments/:id/submit', insurer, PERM('insurance.products.manage', 'insurer'), H(async req => {
    const fulfillment = one('select * from insurance_booking_fulfillments where id=? and insurer_id=?', req.params.id, req.u.id);
    if (!fulfillment) E(404, 'Fulfillment not found');
    if (!['Pending', 'Failed'].includes(fulfillment.status)) E(409, 'Fulfillment is already submitted or issued');
    const settings = typeof systemProviderSettings === 'function' ? systemProviderSettings() : {};
    const endpoint = String(settings.INSURANCE_FULFILLMENT_URL || '').trim();
    const token = String(settings.INSURANCE_FULFILLMENT_TOKEN || '').trim();
    if (!/^https:\/\/\S+$/.test(endpoint) || !token) E(503, 'Insurer fulfillment provider is not configured');
    run("update insurance_booking_fulfillments set status='Submitted',updated_at=? where id=?", new Date().toISOString(), fulfillment.id);
    try {
      const response = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({fulfillmentId:fulfillment.id,bookingId:fulfillment.booking_id,productId:fulfillment.product_id,payload:JSON.parse(fulfillment.payload_json||'{}')})});
      const result = await response.json().catch(()=>({}));
      if (!response.ok) throw new Error(String(result.error || 'Insurer provider rejected the fulfillment'));
      const externalReference = String(result.policyNumber || result.reference || result.externalReference || '').trim() || null;
      const certificateUrl = String(result.certificateUrl || '').trim() || null;
      const status = externalReference || certificateUrl ? 'Issued' : 'Submitted';
      run("update insurance_booking_fulfillments set status=?,external_reference=?,certificate_url=?,failure_reason=null,updated_at=? where id=?",
        status, externalReference, certificateUrl, new Date().toISOString(), fulfillment.id);
      audit(req.u.id,'insurance.fulfillment.submit','insurance_booking_fulfillment',fulfillment.id,{status,externalReference});
      return one('select * from insurance_booking_fulfillments where id=?', fulfillment.id);
    } catch(error) {
      run("update insurance_booking_fulfillments set status='Failed',failure_reason=?,updated_at=? where id=?",
        String(error.message).slice(0,500), new Date().toISOString(), fulfillment.id);
      audit(req.u.id,'insurance.fulfillment.failed','insurance_booking_fulfillment',fulfillment.id,{reason:String(error.message).slice(0,500)});
      E(502,'Insurer fulfillment provider failed');
    }
  }));
  api.post('/insurer/fulfillments/:id/cancel', insurer, PERM('insurance.products.manage', 'insurer'), H(req => {
    const fulfillment = one('select * from insurance_booking_fulfillments where id=? and insurer_id=?', req.params.id, req.u.id);
    if (!fulfillment) E(404, 'Fulfillment not found');
    if (!['Pending', 'Failed', 'Submitted'].includes(fulfillment.status)) E(409, 'Issued fulfillments cannot be cancelled here');
    run("update insurance_booking_fulfillments set status='Cancelled',updated_at=? where id=?", new Date().toISOString(), fulfillment.id);
    audit(req.u.id,'insurance.fulfillment.cancel','insurance_booking_fulfillment',fulfillment.id);
    return one('select * from insurance_booking_fulfillments where id=?', fulfillment.id);
  }));

  api.get('/me/privacy-audit', P, H(req => q(`select id,action,entity,eid,meta,at
    from audit where ((actor=? and action like 'passenger.safety.%') or (actor=? and action in('account.delete','account.export')))
    order by id desc limit 100`, req.u.id, req.u.id).map(row => ({ ...row, meta: (() => { try{return JSON.parse(row.meta||'{}')}catch{return{}} })() }))));
  api.get('/manager/privacy-audit', ROLE('manager', 'accountant'), PERM('passenger.safety.read', 'manager', 'accountant'), H(req => {
    const routeIds = scope(req.u);
    if (!routeIds.length) return [];
    return q(`select id,actor,action,entity,eid,meta,at from audit
      where action in('passenger.safety.read','passenger.safety.update')
      and (tenant_id in(select tenant_id from routes where id in(${routeIds.map(Number).filter(Number.isSafeInteger).join(',')||0}))
        or organization_id in(select organization_id from routes where id in(${routeIds.map(Number).filter(Number.isSafeInteger).join(',')||0}))
        or station_id in(select origin_id from routes where id in(${routeIds.map(Number).filter(Number.isSafeInteger).join(',')||0}))
        or eid=0)
      order by id desc limit 100`);
  }));

  return { insuranceForBooking, publishedProducts, queueInsuranceFulfillment, ensurePrivateSettlement };
};
