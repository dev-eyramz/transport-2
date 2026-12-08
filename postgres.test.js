const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const D=require('better-sqlite3');
const migrate=require('./migrate');
const {createSchemaTemplate}=require('./postgres');

const template=createSchemaTemplate();
const names=new Set(template.tables.map(table=>table.name));
for(const name of[
 'passenger_safety_profiles',
 'insurance_products',
 'trip_insurance_settings',
 'insurance_booking_fulfillments',
 'private_driver_profiles',
 'private_ride_offers',
 'private_ride_requests',
 'private_ride_settlements'
])assert.ok(names.has(name),`PostgreSQL template includes ${name}`);

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'transport-postgres-smoke-'));
const source=path.join(dir,'transport.db');
const db=new D(source);
migrate(db);
const required=[
 'schema_migrations','passenger_safety_profiles','insurance_products','trip_insurance_settings',
 'insurance_booking_fulfillments','private_driver_profiles','private_ride_offers','private_ride_requests','private_ride_settlements'
];
for(const name of required)assert.ok(db.prepare('select 1 x from sqlite_master where type=? and name=?').get('table',name),`SQLite smoke migration creates ${name}`);
db.close();
fs.rmSync(dir,{recursive:true,force:true});
console.log('PostgreSQL schema template and SQLite migration smoke checks passed');
