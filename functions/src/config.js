import admin from 'firebase-admin';
import { Storage } from '@google-cloud/storage';
import cors from 'cors';

if (!admin.apps.length) {
  admin.initializeApp();
}

export const db = admin.firestore();
export const storage = new Storage();

export const corsHandler = cors({ origin:[
  'http://localhost:5173'
],
methods: 'GET, HEAD, PUT, PATCH, POST, DELETE, OPTIONS',
allowedHeaders: ['Content-Type', 'Authorization'],
credentials:true,
optionsSuccessStatus: 204

});

export const firebaseAdmin = admin;