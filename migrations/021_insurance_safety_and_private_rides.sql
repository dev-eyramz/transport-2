create table passenger_safety_profiles(
 passenger_id integer primary key references users(id) on delete cascade,
 date_of_birth text not null,
 ghana_card_encrypted text not null,
 ghana_card_verified integer not null default 0 check(ghana_card_verified in(0,1)),
 next_of_kin_name text not null,
 next_of_kin_phone text not null,
 next_of_kin_relationship text not null,
 updated_at text not null
);

create table insurance_products(
 id integer primary key,
 insurer_id integer not null references users(id),
 name text not null,
 description text not null default '',
 coverage_summary text not null,
 premium_pesewas integer not null check(premium_pesewas>0),
 status text not null default 'Draft' check(status in('Draft','Published','Archived')),
 created_at text not null,
 updated_at text not null
);
create index insurance_products_status on insurance_products(status,insurer_id);

create table trip_insurance_settings(
 id integer primary key,
 route_id integer not null references routes(id),
 travel_date text not null,
 product_id integer not null references insurance_products(id),
 required integer not null default 0 check(required in(0,1)),
 configured_by integer not null references users(id),
 updated_at text not null,
 unique(route_id,travel_date)
);

alter table bookings add column insurance_product_id integer references insurance_products(id);
alter table bookings add column insurance_insurer_id integer references users(id);
alter table bookings add column insurance_name text;
alter table bookings add column insurance_premium_pesewas integer not null default 0;

insert or ignore into ledger_accounts(code,name,account_type) values
 ('4300','Insurance premium payable','liability');

create table private_driver_profiles(
 driver_id integer primary key references users(id) on delete cascade,
 vehicle_registration text not null,
 vehicle_type text not null,
 capacity integer not null check(capacity between 1 and 20),
 verified integer not null default 0 check(verified in(0,1)),
 updated_at text not null
);

create table private_ride_offers(
 id integer primary key,
 driver_id integer not null references users(id),
 origin text not null,
 destination text not null,
 route_stops text not null,
 origin_latitude real not null check(origin_latitude between -90 and 90),
 origin_longitude real not null check(origin_longitude between -180 and 180),
 departure_at text not null,
 seats integer not null check(seats between 1 and 20),
 fare_pesewas integer not null check(fare_pesewas>0),
 status text not null default 'Published' check(status in('Published','Cancelled','Completed')),
 created_at text not null
);
create index private_ride_offers_available on private_ride_offers(status,departure_at);
create index private_ride_offers_driver on private_ride_offers(driver_id,departure_at);

create table private_ride_requests(
 id integer primary key,
 offer_id integer not null references private_ride_offers(id),
 passenger_id integer not null references users(id),
 pickup text not null,
 destination text not null,
 seats integer not null check(seats between 1 and 20),
 status text not null check(status in('Accepted','PendingDriverAcceptance','Rejected','Cancelled')),
 created_at text not null
);
create index private_ride_requests_offer on private_ride_requests(offer_id,status);
create index private_ride_requests_passenger on private_ride_requests(passenger_id,created_at);

insert or ignore into role_permissions(role,permission) values
 ('manager','insurance.manage'),
 ('manager','passenger.safety.read'),
 ('driver','passenger.safety.read'),
 ('private_driver','private_rides.manage'),
 ('insurer','insurance.products.manage');
