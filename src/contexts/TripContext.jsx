import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  generateId, getTrips, saveTrip, deleteTrip as dbDeleteTrip,
  getEventsByTrip, saveEvent, deleteEvent as dbDeleteEvent, deleteEventsByTrip,
  getExpensesByTrip, saveExpense, deleteExpense as dbDeleteExpense, deleteExpensesByTrip,
  getParticipantsByTrip, saveParticipant, deleteParticipant as dbDeleteParticipant,
  getSetting, setSetting
} from '../lib/storage';
import { logger } from '../utils/logger';

const TripContext = createContext({});

export const useTrip = () => {
  const context = useContext(TripContext);
  if (!context) throw new Error('useTrip deve ser usado dentro de um TripProvider');
  return context;
};

export const TripProvider = ({ children }) => {
  const [trips, setTrips] = useState([]);
  const [currentTrip, setCurrentTripState] = useState(null);
  const [events, setEvents] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTrips = useCallback(async () => {
    try {
      const allTrips = await getTrips();
      setTrips(allTrips);
      const savedTripId = await getSetting('currentTripId');
      const activeTrip = allTrips.find(t => t.id === savedTripId && t.status !== 'archived')
        || allTrips.find(t => t.status !== 'archived')
        || null;
      if (activeTrip) setCurrentTripState(activeTrip);
    } catch (err) {
      logger.error('Erro ao carregar viagens:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTripData = useCallback(async (tripId) => {
    if (!tripId) {
      setEvents([]);
      setExpenses([]);
      setParticipants([]);
      return;
    }
    try {
      const [evts, exps, parts] = await Promise.all([
        getEventsByTrip(tripId),
        getExpensesByTrip(tripId),
        getParticipantsByTrip(tripId)
      ]);
      setEvents(evts.sort((a, b) => new Date(a.date) - new Date(b.date)));
      setExpenses(exps.sort((a, b) => new Date(a.date) - new Date(b.date)));
      setParticipants(parts);
    } catch (err) {
      logger.error('Erro ao carregar dados da viagem:', err);
    }
  }, []);

  useEffect(() => { loadTrips(); }, [loadTrips]);
  useEffect(() => { loadTripData(currentTrip?.id); }, [currentTrip, loadTripData]);

  const setCurrentTrip = async (trip) => {
    setCurrentTripState(trip);
    await setSetting('currentTripId', trip?.id ?? null);
  };

  const createTrip = async (tripData) => {
    try {
      const newTrip = {
        id: generateId(),
        ...tripData,
        status: 'active',
        createdAt: new Date().toISOString()
      };
      await saveTrip(newTrip);
      setTrips(prev => [...prev, newTrip]);
      setCurrentTripState(newTrip);
      await setSetting('currentTripId', newTrip.id);
      return { success: true, tripId: newTrip.id };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const updateTrip = async (tripId, tripData) => {
    try {
      const existing = trips.find(t => t.id === tripId);
      if (!existing) throw new Error('Viagem nao encontrada');
      const updated = { ...existing, ...tripData, updatedAt: new Date().toISOString() };
      await saveTrip(updated);
      setTrips(prev => prev.map(t => t.id === tripId ? updated : t));
      // Usa setter funcional para garantir que o check usa o currentTrip mais recente
      setCurrentTripState(prev => prev?.id === tripId ? updated : prev);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const deleteTrip = async (tripId) => {
    try {
      await Promise.all([
        dbDeleteTrip(tripId),
        deleteEventsByTrip(tripId),
        deleteExpensesByTrip(tripId)
      ]);
      setTrips(prev => prev.filter(t => t.id !== tripId));
      if (currentTrip?.id === tripId) {
        const remaining = trips.filter(t => t.id !== tripId && t.status !== 'archived');
        const next = remaining[0] || null;
        setCurrentTripState(next);
        await setSetting('currentTripId', next?.id ?? null);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const addParticipant = async (tripId, participantName) => {
    try {
      const cleanName = participantName.trim();
      if (!cleanName) throw new Error('Nome invalido');
      const existing = participants.find(
        p => p.tripId === tripId && p.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (existing) throw new Error('Participante ja existe');
      const colors = ['#0EA5E9', '#2DD4BF', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#6366F1'];
      const usedColors = participants.filter(p => p.tripId === tripId).map(p => p.color);
      const color = colors.find(c => !usedColors.includes(c)) || colors[participants.length % colors.length];
      const newParticipant = {
        id: generateId(),
        tripId,
        name: cleanName,
        color,
        createdAt: new Date().toISOString()
      };
      await saveParticipant(newParticipant);
      setParticipants(prev => [...prev, newParticipant]);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const removeParticipant = async (participantId) => {
    try {
      await dbDeleteParticipant(participantId);
      setParticipants(prev => prev.filter(p => p.id !== participantId));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const addEvent = async (eventData) => {
    if (!currentTrip) return { success: false, error: 'Nenhuma viagem selecionada' };
    try {
      const newEvent = {
        id: generateId(),
        ...eventData,
        tripId: currentTrip.id,
        createdAt: new Date().toISOString()
      };
      await saveEvent(newEvent);
      setEvents(prev => [...prev, newEvent].sort((a, b) => new Date(a.date) - new Date(b.date)));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const updateEvent = async (eventId, eventData) => {
    try {
      const existing = events.find(e => e.id === eventId);
      if (!existing) throw new Error('Evento nao encontrado');
      const updated = { ...existing, ...eventData, updatedAt: new Date().toISOString() };
      await saveEvent(updated);
      setEvents(prev => prev.map(e => e.id === eventId ? updated : e).sort((a, b) => new Date(a.date) - new Date(b.date)));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const deleteEvent = async (eventId) => {
    try {
      await dbDeleteEvent(eventId);
      setEvents(prev => prev.filter(e => e.id !== eventId));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const addExpense = async (expenseData) => {
    if (!currentTrip) return { success: false, error: 'Nenhuma viagem selecionada' };
    try {
      if (!expenseData.amount || expenseData.amount <= 0) throw new Error('Valor deve ser maior que zero');
      const newExpense = {
        id: generateId(),
        ...expenseData,
        amount: Number(expenseData.amount),
        tripId: currentTrip.id,
        createdAt: new Date().toISOString()
      };
      await saveExpense(newExpense);
      setExpenses(prev => [...prev, newExpense].sort((a, b) => new Date(a.date) - new Date(b.date)));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const updateExpense = async (expenseId, expenseData) => {
    try {
      const existing = expenses.find(e => e.id === expenseId);
      if (!existing) throw new Error('Despesa nao encontrada');
      const updated = { ...existing, ...expenseData, amount: Number(expenseData.amount), updatedAt: new Date().toISOString() };
      await saveExpense(updated);
      setExpenses(prev => prev.map(e => e.id === expenseId ? updated : e));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const deleteExpense = async (expenseId) => {
    try {
      await dbDeleteExpense(expenseId);
      setExpenses(prev => prev.filter(e => e.id !== expenseId));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const value = {
    trips,
    currentTrip,
    setCurrentTrip,
    events,
    expenses,
    participants,
    loading,
    createTrip,
    updateTrip,
    deleteTrip,
    addParticipant,
    removeParticipant,
    addEvent,
    updateEvent,
    deleteEvent,
    addExpense,
    updateExpense,
    deleteExpense,
    reloadData: () => loadTripData(currentTrip?.id)
  };

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
};
