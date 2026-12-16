import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import request from 'supertest';

test('complete booking, permissions, collision and payment flow', {timeout:120000}, async()=>{
 const db=new PGlite();
 let pool;
 try{
  ({pool}=await import('../server/db.js'));const {app}=await import('../server/app.js');
  await db.exec(await readFile(new URL('../server/migrations/001_initial.sql',import.meta.url),'utf8'));
  const sample=await readFile(new URL('../server/sample-listings.sql',import.meta.url),'utf8');await db.exec(sample);await db.exec(sample);
  assert.equal((await db.query('SELECT count(*)::int n FROM listings WHERE sample=true')).rows[0].n,6);
  pool.query=async(sql,params=[])=>{const r=await db.query(sql,params);return {...r,rowCount:r.rows.length||r.affectedRows||0}};
  pool.connect=async()=>({query:pool.query,release:()=>{}});
  const customer=request.agent(app),vendor=request.agent(app),other=request.agent(app);
  for(const [client,name,role] of [[customer,'customer','customer'],[vendor,'vendor','vendor'],[other,'other','customer']]){let r=await client.post('/api/auth/register').send({name,email:`${name}@example.test`,password:'test-password-123',role});assert.equal(r.status,200,JSON.stringify(r.body));}
  const vid=(await pool.query("SELECT id FROM users WHERE email='vendor@example.test'")).rows[0].id;
  const p=await pool.query("INSERT INTO vendor_profiles(user_id,business_name,city) VALUES($1,'Sample vendor','Delhi') RETURNING id",[vid]);
  const c=await pool.query("SELECT id FROM categories WHERE name='Venues'");
  const l=await pool.query("INSERT INTO listings(vendor_id,category_id,name,description,city,price,price_unit,capacity,status,sample) VALUES($1,$2,'Sample hall','Sample','Delhi',45000,'event',500,'approved',true) RETURNING id",[p.rows[0].id,c.rows[0].id]);const listing_id=Number(l.rows[0].id);
  let search=await request(app).get('/api/listings?city=Delhi&budget=50000&capacity=100');assert.equal(search.status,200,JSON.stringify(search.body));assert.ok(search.body.items.some(item=>Number(item.id)===listing_id));
  assert.equal((await customer.get('/api/admin/overview')).status,403);
  const payload={listing_id,event_type:'Wedding',event_date:'2027-05-12',city:'Delhi',guests:150};
  assert.equal((await customer.post('/api/bookings').send({...payload,event_date:'2027-02-30'})).status,400);
  assert.equal((await customer.get('/api/admin/review-queue')).status,403);
  assert.equal((await other.put(`/api/vendor/listings/${listing_id}/availability`).send({date:payload.event_date,available:false})).status,403);
  const first=await customer.post('/api/bookings').send(payload);assert.equal(first.status,201,JSON.stringify(first.body));const bid=first.body.booking.id;
  assert.equal((await other.post(`/api/bookings/${bid}/status`).send({status:'accepted'})).status,403);
  assert.equal((await vendor.post(`/api/bookings/${bid}/status`).send({status:'confirmed'})).status,403);
  assert.equal((await vendor.post(`/api/bookings/${bid}/status`).send({status:'reviewing'})).status,200);
  assert.equal((await vendor.post(`/api/bookings/${bid}/status`).send({status:'quoted',quote:50000,cancellation_terms:'Refund subject to terms'})).status,200);
  assert.equal((await customer.post(`/api/bookings/${bid}/status`).send({status:'accepted'})).status,200);
  const pay=await customer.post(`/api/bookings/${bid}/simulated-payment`).send({});assert.equal(pay.status,201);assert.equal(pay.body.payment.status,'simulated_pending');
  assert.equal((await vendor.post(`/api/bookings/${bid}/status`).send({status:'confirmed'})).status,200);
  const second=await other.post('/api/bookings').send(payload);const bid2=second.body.booking.id;
  await vendor.post(`/api/bookings/${bid2}/status`).send({status:'reviewing'});await vendor.post(`/api/bookings/${bid2}/status`).send({status:'quoted',quote:50000,cancellation_terms:'Terms'});await other.post(`/api/bookings/${bid2}/status`).send({status:'accepted'});
  assert.equal((await vendor.post(`/api/bookings/${bid2}/status`).send({status:'confirmed'})).status,409);
  assert.equal((await vendor.post(`/api/bookings/${bid}/status`).send({status:'completed'})).status,200);
  assert.equal((await customer.post('/api/reviews').send({booking_id:Number(bid),rating:5,body:'Sample review'})).status,201);
 }finally{if(pool)await pool.end();await db.close()}
});
