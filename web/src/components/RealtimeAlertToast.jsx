import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertOctagon, AlertTriangle, FileText, X } from 'lucide-react';
import { emergencyService } from '../services/emergencyService';
import { incidentService } from '../services/incidentService';
import { requestService } from '../services/requestService';
import { formatDateTime } from '../utils/formatters';

const playWebAlertSound = (isEmergency) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const tones = isEmergency ? [880, 660, 880] : [587.33, 783.99];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isEmergency ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.1, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.14);
    });
  } catch {
    // Browser autoplay policy may block audio before first user interaction
  }
};

const RealtimeAlertToast = ({ basePath = '/admin' }) => {
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const seenAlertIdsRef = useRef(new Set());
  const seenIncidentIdsRef = useRef(new Set());
  const seenRequestIdsRef = useRef(new Set());
  const initializedRef = useRef(false);
  const timerRef = useRef(null);

  const triggerToast = (item) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(item);
    playWebAlertSound(item.kind === 'EMERGENCY');
    timerRef.current = setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  useEffect(() => {
    let active = true;

    const poll = async () => {
      try {
        const [alertsRes, incidentsRes, requestsRes] = await Promise.allSettled([
          emergencyService.getAlerts(),
          incidentService.getIncidents(),
          requestService.getRequests(),
        ]);
        if (!active) return;

        const alerts =
          alertsRes.status === 'fulfilled'
            ? (alertsRes.value?.results || alertsRes.value || [])
            : [];
        const incidents =
          incidentsRes.status === 'fulfilled'
            ? (incidentsRes.value?.results || incidentsRes.value || [])
            : [];
        const requests =
          requestsRes.status === 'fulfilled'
            ? (requestsRes.value?.results || requestsRes.value || [])
            : [];

        const alertList = Array.isArray(alerts) ? alerts : [];
        const incidentList = Array.isArray(incidents) ? incidents : [];
        const requestList = Array.isArray(requests) ? requests : [];

        if (!initializedRef.current) {
          alertList.forEach((a) => seenAlertIdsRef.current.add(a.id));
          incidentList.forEach((i) => seenIncidentIdsRef.current.add(i.id));
          requestList.forEach((r) => seenRequestIdsRef.current.add(r.id));
          initializedRef.current = true;
          return;
        }

        const newAlerts = alertList.filter(
          (a) => !seenAlertIdsRef.current.has(a.id) && a.status === 'PENDING'
        );
        const newIncidents = incidentList.filter(
          (i) => !seenIncidentIdsRef.current.has(i.id) && i.status === 'SUBMITTED'
        );
        const newRequests = requestList.filter(
          (r) => !seenRequestIdsRef.current.has(r.id) && r.status === 'SUBMITTED'
        );

        newAlerts.forEach((a) => seenAlertIdsRef.current.add(a.id));
        newIncidents.forEach((i) => seenIncidentIdsRef.current.add(i.id));
        newRequests.forEach((r) => seenRequestIdsRef.current.add(r.id));

        if (newAlerts.length > 0) {
          const latest = newAlerts[0];
          triggerToast({
            kind: 'EMERGENCY',
            title: 'Emergency Alert',
            guard: latest.guard_name || `Guard #${latest.guard}`,
            location: latest.site_name || (latest.latitude ? `${latest.latitude}, ${latest.longitude}` : 'Location not provided'),
            time: formatDateTime(latest.alert_timestamp || latest.created_at),
            route: `${basePath}/emergency`,
          });
        } else if (newIncidents.length > 0) {
          const latest = newIncidents[0];
          triggerToast({
            kind: 'INCIDENT',
            title: latest.title || 'New Incident Reported',
            guard: latest.guard_name || `Guard #${latest.guard}`,
            location: latest.site_name || 'Assigned Site',
            time: formatDateTime(latest.incident_timestamp || latest.created_at),
            route: `${basePath}/incidents`,
          });
        } else if (newRequests.length > 0) {
          const latest = newRequests[0];
          triggerToast({
            kind: 'REQUEST',
            title: latest.title || 'New Guard Request',
            guard: latest.guard_name || `Guard #${latest.guard}`,
            location: latest.site_name || 'Assigned Site',
            time: formatDateTime(latest.request_timestamp || latest.created_at),
            route: `${basePath}/requests`,
          });
        }
      } catch {
        // Ignore transient network errors
      }
    };

    poll();
    const interval = setInterval(poll, 4000);
    return () => {
      active = false;
      clearInterval(interval);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [basePath]);

  if (!toast) return null;

  const isEmergency = toast.kind === 'EMERGENCY';

  return (
    <div
      className={`realtime-toast ${isEmergency ? 'realtime-toast--emergency' : 'realtime-toast--incident'}`}
      onClick={() => {
        setToast(null);
        navigate(toast.route);
      }}
      role="alert"
    >
      <div className="realtime-toast-icon">
        {isEmergency ? <AlertOctagon size={20} /> : toast.kind === 'REQUEST' ? <FileText size={20} /> : <AlertTriangle size={20} />}
      </div>
      <div className="realtime-toast-body">
        <div className="realtime-toast-kicker">
          {isEmergency ? 'EMERGENCY ALERT' : toast.kind === 'REQUEST' ? 'GUARD REQUEST' : 'INCIDENT REPORT'}
        </div>
        <div className="realtime-toast-title">{toast.title}</div>
        <div className="realtime-toast-meta">
          Guard: <strong>{toast.guard}</strong> · {toast.location}
        </div>
        <div className="realtime-toast-time">{toast.time}</div>
      </div>
      <button
        type="button"
        className="realtime-toast-close"
        onClick={(e) => {
          e.stopPropagation();
          setToast(null);
        }}
        aria-label="Dismiss notification"
      >
        <X size={15} />
      </button>
    </div>
  );
};

export default RealtimeAlertToast;
