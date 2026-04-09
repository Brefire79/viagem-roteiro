import { openDB } from 'idb';

const DB_NAME = 'viagem-bre-db';
const DB_VERSION = 1;

// Inicializa o banco IndexedDB
export const initDB = () => openDB(DB_NAME, DB_VERSION, {
  upgrade(db) {
    // Store de viagens
    if (!db.objectStoreNames.contains('trips')) {
      const tripsStore = db.createObjectStore('trips', { keyPath: 'id' });
      tripsStore.createIndex('status', 'status');
    }
    // Store de eventos
    if (!db.objectStoreNames.contains('events')) {
      const eventsStore = db.createObjectStore('events', { keyPath: 'id' });
      eventsStore.createIndex('tripId', 'tripId');
    }
    // Store de despesas
    if (!db.objectStoreNames.contains('expenses')) {
      const expensesStore = db.createObjectStore('expenses', { keyPath: 'id' });
      expensesStore.createIndex('tripId', 'tripId');
    }
    // Store de participantes locais
    if (!db.objectStoreNames.contains('participants')) {
      const participantsStore = db.createObjectStore('participants', { keyPath: 'id' });
      participantsStore.createIndex('tripId', 'tripId');
    }
    // Store de configurações
    if (!db.objectStoreNames.contains('settings')) {
      db.createObjectStore('settings', { keyPath: 'key' });
    }
  }
});

// Gerador de ID único (substitui o ID do Firestore)
export const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// ============ TRIPS ============
export const getTrips = async () => {
  const db = await initDB();
  return db.getAll('trips');
};

export const getTrip = async (id) => {
  const db = await initDB();
  return db.get('trips', id);
};

export const saveTrip = async (trip) => {
  const db = await initDB();
  await db.put('trips', trip);
  return trip;
};

export const deleteTrip = async (id) => {
  const db = await initDB();
  await db.delete('trips', id);
};

// ============ EVENTS ============
export const getEventsByTrip = async (tripId) => {
  const db = await initDB();
  return db.getAllFromIndex('events', 'tripId', tripId);
};

export const saveEvent = async (event) => {
  const db = await initDB();
  await db.put('events', event);
  return event;
};

export const deleteEvent = async (id) => {
  const db = await initDB();
  await db.delete('events', id);
};

export const deleteEventsByTrip = async (tripId) => {
  const db = await initDB();
  const events = await db.getAllFromIndex('events', 'tripId', tripId);
  const tx = db.transaction('events', 'readwrite');
  await Promise.all(events.map(e => tx.store.delete(e.id)));
  await tx.done;
};

// ============ EXPENSES ============
export const getExpensesByTrip = async (tripId) => {
  const db = await initDB();
  return db.getAllFromIndex('expenses', 'tripId', tripId);
};

export const saveExpense = async (expense) => {
  const db = await initDB();
  await db.put('expenses', expense);
  return expense;
};

export const deleteExpense = async (id) => {
  const db = await initDB();
  await db.delete('expenses', id);
};

export const deleteExpensesByTrip = async (tripId) => {
  const db = await initDB();
  const expenses = await db.getAllFromIndex('expenses', 'tripId', tripId);
  const tx = db.transaction('expenses', 'readwrite');
  await Promise.all(expenses.map(e => tx.store.delete(e.id)));
  await tx.done;
};

// ============ PARTICIPANTS ============
export const getParticipantsByTrip = async (tripId) => {
  const db = await initDB();
  return db.getAllFromIndex('participants', 'tripId', tripId);
};

export const saveParticipant = async (participant) => {
  const db = await initDB();
  await db.put('participants', participant);
  return participant;
};

export const deleteParticipant = async (id) => {
  const db = await initDB();
  await db.delete('participants', id);
};

// ============ SETTINGS ============
export const getSetting = async (key) => {
  const db = await initDB();
  const result = await db.get('settings', key);
  return result?.value ?? null;
};

export const setSetting = async (key, value) => {
  const db = await initDB();
  await db.put('settings', { key, value });
};
