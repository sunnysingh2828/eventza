import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import {app} from '../server/app.js';
import {pool} from '../server/db.js';
test('private endpoints reject unauthenticated requests',async()=>{for(const path of ['/api/me','/api/saved','/api/bookings','/api/admin/overview']){const res=await request(app).get(path);assert.equal(res.status,401);assert.ok(res.body.error)}});
test('registration validates before database access',async()=>{const res=await request(app).post('/api/auth/register').send({email:'invalid',password:'short',role:'admin'});assert.equal(res.status,400);assert.equal(res.body.error.code,'VALIDATION_ERROR')});
test.after(async()=>{await pool.end()});
