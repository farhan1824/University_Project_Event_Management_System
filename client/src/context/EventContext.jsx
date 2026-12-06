import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { eventAPI } from '../services/api';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';

const EventContext = createContext();

const getCacheKey = (userId) => `eventops_events_cache_${userId}`;

const readSessionCache = (userId) => {
  if (!userId) return null;
  try {
    const raw = sessionStorage.getItem(getCacheKey(userId));
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

const writeSessionCache = (userId, payload) => {
  if (!userId) return;
  try {
    sessionStorage.setItem(getCacheKey(userId), JSON.stringify(payload));
  } catch (e) {
    // Ignore quota errors
  }
};

export const EventProvider = ({ children }) => {
  const { socket } = useSocket();
  const { user } = useAuth();
  const userId = user?.id || null;

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [currentEventData, setCurrentEventData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const detailsCacheRef = useRef({});
  const detailsTimestampRef = useRef({});
  const eventsRef = useRef([]);
  const selectedEventIdRef = useRef(null);
  eventsRef.current = events;
  selectedEventIdRef.current = selectedEventId;

  // Hydrate from session cache & fetch latest events when user logs in or switches account
  useEffect(() => {
    detailsCacheRef.current = {};

    if (!userId) {
      setEvents([]);
      setSelectedEventId(null);
      setCurrentEventData(null);
      setLoading(false);
      setDetailsLoading(false);
      return;
    }

    const cached = readSessionCache(userId);
    if (cached && Array.isArray(cached.events) && cached.events.length > 0) {
      if (cached.detailsMap) {
        detailsCacheRef.current = cached.detailsMap;
      }
      setEvents(cached.events);
      const cachedSelected = cached.selectedEventId && cached.events.some(e => e.id === cached.selectedEventId)
        ? cached.selectedEventId
        : cached.events[0].id;
      setSelectedEventId(cachedSelected);
      if (detailsCacheRef.current[cachedSelected]) {
        setCurrentEventData(detailsCacheRef.current[cachedSelected]);
      }
      setLoading(false);
    } else {
      setLoading(true);
    }

    loadEvents(userId, !(cached && cached.events?.length > 0));
  }, [userId]);

  // Load specific event details only when selectedEventId changes
  useEffect(() => {
    if (!selectedEventId || !userId) {
      setCurrentEventData(null);
      setDetailsLoading(false);
      return;
    }

    const cachedDetail = detailsCacheRef.current[selectedEventId];
    if (cachedDetail) {
      setCurrentEventData(cachedDetail);
      setDetailsLoading(false);
    } else {
      setDetailsLoading(true);
    }

    // Skip redundant getById immediately after getAll already hydrated fresh details
    const lastFetched = detailsTimestampRef.current[selectedEventId] || 0;
    if (Date.now() - lastFetched > 3000 || !cachedDetail) {
      loadEventDetails(selectedEventId, userId);
    }
  }, [selectedEventId, userId]);

  // Join socket room independently so socket connect doesn't trigger redundant API calls
  useEffect(() => {
    if (selectedEventId && socket && userId) {
      socket.emit('join_event', { eventId: selectedEventId, userId, role: user?.role });
    }
  }, [selectedEventId, socket, userId, user?.role]);

  // Listen for socket updates to the active event
  useEffect(() => {
    if (!socket) return;

    const handleRealtimeRefresh = () => {
      if (selectedEventIdRef.current && userId) {
        loadEventDetails(selectedEventIdRef.current, userId);
      }
    };

    socket.on('task_updated', handleRealtimeRefresh);
    socket.on('issue_updated', handleRealtimeRefresh);

    return () => {
      socket.off('task_updated', handleRealtimeRefresh);
      socket.off('issue_updated', handleRealtimeRefresh);
    };
  }, [socket, userId]);

  const loadEvents = async (activeUserId = userId, showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      const res = await eventAPI.getAll();
      if (res.data.success) {
        const eventList = res.data.data || [];
        setEvents(eventList);

        let nextSelectedId = selectedEventIdRef.current;
        if (eventList.length > 0) {
          const now = Date.now();
          // Hydrate full details immediately for all events that include bundled health & departments
          eventList.forEach(evt => {
            if (evt.health) {
              detailsCacheRef.current[evt.id] = {
                event: evt,
                health: evt.health,
                departments: evt.departments || []
              };
              detailsTimestampRef.current[evt.id] = now;
            }
          });

          const exists = eventList.some(e => e.id === nextSelectedId);
          if (!exists) {
            nextSelectedId = eventList[0].id;
            setSelectedEventId(nextSelectedId);
          }

          if (nextSelectedId && detailsCacheRef.current[nextSelectedId]) {
            setCurrentEventData(detailsCacheRef.current[nextSelectedId]);
            setDetailsLoading(false);
          }
        } else {
          nextSelectedId = null;
          setSelectedEventId(null);
          setCurrentEventData(null);
        }

        writeSessionCache(activeUserId, {
          events: eventList,
          selectedEventId: nextSelectedId,
          detailsMap: detailsCacheRef.current
        });
      }
    } catch (err) {
      console.error('Failed to load events:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadEventDetails = async (eventId, activeUserId = userId) => {
    try {
      const res = await eventAPI.getById(eventId);
      if (res.data.success) {
        detailsCacheRef.current[eventId] = res.data.data;
        detailsTimestampRef.current[eventId] = Date.now();
        if (selectedEventIdRef.current === eventId) {
          setCurrentEventData(res.data.data);
        }
        writeSessionCache(activeUserId, {
          events: eventsRef.current,
          selectedEventId: selectedEventIdRef.current || eventId,
          detailsMap: detailsCacheRef.current
        });
      }
    } catch (err) {
      console.error('Failed to load event details:', err);
    } finally {
      if (selectedEventIdRef.current === eventId) {
        setDetailsLoading(false);
      }
    }
  };

  const switchEvent = (eventId) => {
    if (eventId === selectedEventId) return;
    setSelectedEventId(eventId);
    writeSessionCache(userId, {
      events: eventsRef.current,
      selectedEventId: eventId,
      detailsMap: detailsCacheRef.current
    });
  };

  const refreshEventData = () => {
    if (selectedEventId) {
      loadEventDetails(selectedEventId, userId);
    }
    loadEvents(userId, false);
  };

  return (
    <EventContext.Provider value={{
      events,
      selectedEventId,
      currentEventData,
      loading,
      detailsLoading,
      switchEvent,
      refreshEventData,
      loadEvents
    }}>
      {children}
    </EventContext.Provider>
  );
};

export const useEvent = () => useContext(EventContext);
