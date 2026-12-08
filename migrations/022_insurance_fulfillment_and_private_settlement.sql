create table insurance_booking_fulfillments(
 id integer primary key,
 booking_id integer not null unique references bookings(id) on delete cascade,
 insurer_id integer not null references users(id),
 product_id integer not null references insurance_products(id),
 status text not null default 'Pending' check(status in('Pending','Submitted','Issued','Failed','Cancelled')),
 external_reference text,
 certificate_url text,
 payload_json text,
 failure_reason text,
 created_at text not null,
 updated_at text not null
);
create index insurance_booking_fulfillments_status on insurance_booking_fulfillments(status,insurer_id);

create table private_ride_settlements(
 id integer primary key,
 request_id integer not null unique references private_ride_requests(id) on delete cascade,
 offer_id integer not null references private_ride_offers(id),
 driver_id integer not null references users(id),
 passenger_id integer not null references users(id),
 amount_pesewas integer not null check(amount_pesewas>0),
 status text not null default 'Pending' check(status in('Pending','Paid','Settled','Disputed','Cancelled')),
 payment_method text not null default 'Direct',
 payment_reference text,
 recorded_by integer references users(id),
 created_at text not null,
 updated_at text not null,
 settled_at text
);
create index private_ride_settlements_status on private_ride_settlements(status,driver_id);
