import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Phone,
  Mail,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  Loader2,
  Copy,
  Check,
  AlertCircle,
  Armchair,
  MessageCircle,
} from 'lucide-react';
import {
  RESTAURANT_INFO,
  TIME_SLOTS,
  SEATING_OPTIONS,
} from '../../data/restaurantData';
import { createReservation } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../ui/ToastProvider';
import { DiamondDivider } from '../ui/Ornament';
import { ScrollReveal } from '../ui/ScrollReveal';

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildWhatsAppUrl(data, refCode = '') {
  const target = (
    import.meta.env.VITE_WHATSAPP_NUMBER || RESTAURANT_INFO.whatsappNumber
  ).replace(/\D/g, '');
  const lines = [
    'Hello Aurelia Hearth & Table,',
    'I would like to reserve a table:',
    '',
    refCode ? `Reference ID: ${refCode}` : null,
    `Name: ${data.name}`,
    `Phone: ${data.phone}`,
    `Date: ${data.date || data.reservation_date}`,
    `Time: ${data.time || data.reservation_time}`,
    `Guests: ${data.guests}`,
    `Seating: ${data.seating || 'Main Dining'}`,
    (data.specialRequests || data.special_requests)
      ? `Special Requests: ${data.specialRequests || data.special_requests}`
      : null,
  ].filter(Boolean);

  return `https://wa.me/${target}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function Reservation({ prefillNote = '', onClearPrefill }) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    date: getTodayIso(),
    time: '7:30 PM',
    guests: '2',
    seating: 'Main Dining',
    specialRequests: '',
  });

  useEffect(() => {
    if (profile) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || profile.full_name || '',
        phone: prev.phone || profile.phone || '',
        email: prev.email || profile.email || '',
      }));
    }
  }, [profile]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (prefillNote) {
      setConfirmation(null);
      setForm((prev) => ({ ...prev, specialRequests: prefillNote }));
      if (onClearPrefill) onClearPrefill();
    }
  }, [prefillNote, onClearPrefill]);

  const validate = ({ requireEmail = true } = {}) => {
    const nextErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name.';
    }
    if (!form.phone.trim() || form.phone.replace(/\D/g, '').length < 7) {
      nextErrors.phone = 'Enter a valid phone number (at least 7 digits).';
    }
    if (
      requireEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!form.date || form.date < getTodayIso()) {
      nextErrors.date = 'Choose today or a future date.';
    }
    if (!form.time) {
      nextErrors.time = 'Please select a dining time.';
    }
    const guestCount = Number(form.guests);
    if (!guestCount || guestCount < 1 || guestCount > 16) {
      nextErrors.guests = 'Party size must be between 1 and 16 guests.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate({ requireEmail: true })) return;

    setSubmitting(true);
    try {
      const saved = await createReservation({
        ...form,
        userId: user?.id || null,
        bookingChannel: 'web',
      });
      setConfirmation(saved);
      showToast(`Reservation ${saved.confirmation_code} saved!`);
    } catch (err) {
      setSubmitError(err.message || 'Unable to confirm reservation right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsAppBooking = async () => {
    setSubmitError('');
    if (!validate({ requireEmail: false })) {
      showToast('Complete your name, phone, date, time, and guest count for WhatsApp booking.', 'info');
      return;
    }

    let refCode = '';
    try {
      const saved = await createReservation({
        ...form,
        userId: user?.id || null,
        email: form.email.trim() || 'whatsapp-guest@aureliadining.com',
        bookingChannel: 'whatsapp',
      });
      refCode = saved.confirmation_code;
      setConfirmation(saved);
    } catch {
      // Still allow opening WhatsApp cleanly even if DB is offline
    }

    const url = buildWhatsAppUrl(form, refCode);
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast('Opening WhatsApp with your booking details...');
  };

  const copyCode = async () => {
    if (!confirmation?.confirmation_code) return;
    try {
      await navigator.clipboard.writeText(confirmation.confirmation_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      showToast('Reference ID copied!');
    } catch {
      // ignore
    }
  };

  const resetForm = () => {
    setConfirmation(null);
    setSubmitError('');
    setForm({
      name: '',
      phone: '',
      email: '',
      date: getTodayIso(),
      time: '7:30 PM',
      guests: '2',
      seating: 'Main Dining',
      specialRequests: '',
    });
  };

  return (
    <section
      id="reservation"
      className="relative z-20 bg-obsidian-deep pb-24 pt-10 lg:pt-0"
    >
      <div className="container-luxury lg:-mt-32">
        <ScrollReveal>
          <div className="grid grid-cols-1 overflow-hidden border border-gold/25 bg-obsidian-deep shadow-[0_36px_100px_rgba(0,0,0,0.75)] lg:grid-cols-12">
            {/* Booking Form Column */}
            <div className="p-7 sm:p-11 lg:col-span-8 lg:p-14 bg-[#100F0C]">
              <AnimatePresence mode="wait">
                {confirmation ? (
                  <motion.div
                    key="confirmed"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex min-h-[440px] flex-col items-center justify-center text-center py-6"
                  >
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/50 bg-gold/10 text-gold">
                      <CheckCircle2 className="h-8 w-8" />
                    </div>
                    <span className="section-subtitle mt-6">
                      Reservation Received · Status: Pending
                    </span>
                    <h2 className="mt-2 font-serif text-4xl sm:text-5xl text-cream">
                      We Await Your Arrival
                    </h2>
                    <DiamondDivider className="my-5" />
                    <p className="max-w-md text-sm leading-relaxed text-cream-muted/85">
                      Thank you,{' '}
                      <span className="text-cream font-medium">
                        {confirmation.name}
                      </span>
                      . Your booking for{' '}
                      <span className="text-gold">{confirmation.guests} guests</span>{' '}
                      on{' '}
                      <span className="text-gold">
                        {confirmation.reservation_date}
                      </span>{' '}
                      at{' '}
                      <span className="text-gold">
                        {confirmation.reservation_time}
                      </span>{' '}
                      ({confirmation.seating}) has been logged for our concierge.
                    </p>

                    <div className="mt-7 flex items-center gap-3 border border-gold/35 bg-obsidian-card px-5 py-3">
                      <span className="text-[10.5px] uppercase tracking-[0.22em] text-silver">
                        Ref ID:
                      </span>
                      <span className="font-mono text-base font-semibold tracking-wider text-gold">
                        {confirmation.confirmation_code}
                      </span>
                      <button
                        type="button"
                        onClick={copyCode}
                        aria-label="Copy confirmation code"
                        className="ml-1 text-gold/80 hover:text-gold transition-colors"
                      >
                        {copied ? (
                          <Check className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <p className="mt-4 text-xs text-silver max-w-md">
                      {confirmation.email_sent
                        ? `Confirmation email sent to ${confirmation.email}.`
                        : `Email notification is optional (configure SMTP in .env to auto-email ${confirmation.email}). Save your reference ID or message us on WhatsApp below.`}
                    </p>

                    <div className="mt-8 flex flex-wrap justify-center gap-3">
                      <a
                        href={buildWhatsAppUrl(
                          confirmation,
                          confirmation.confirmation_code
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 border border-emerald-400/50 bg-emerald-600/20 px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-200 transition-colors hover:bg-emerald-500 hover:text-obsidian"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Share on WhatsApp
                      </a>
                      <button
                        type="button"
                        onClick={resetForm}
                        className="btn-luxury !py-3 !px-6 !text-[11px]"
                      >
                        Make Another Booking
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubmit}
                    noValidate
                  >
                    <div className="text-center mb-9">
                      <span className="section-subtitle">Online &amp; WhatsApp Booking</span>
                      <h2 className="mt-2 font-serif text-4xl sm:text-5xl text-cream">
                        Book a Table
                      </h2>
                      <p className="mt-3 text-sm text-silver">
                        Call concierge{' '}
                        <a
                          href={RESTAURANT_INFO.phoneHref}
                          className="text-gold hover:underline"
                        >
                          {RESTAURANT_INFO.phone}
                        </a>{' '}
                        or reserve online / via WhatsApp below.
                      </p>
                    </div>

                    {submitError && (
                      <div className="mb-6 flex items-center gap-3 border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-200">
                        <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                        {submitError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="res-name" className="sr-only">
                          Full Name
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                          <input
                            id="res-name"
                            type="text"
                            placeholder="Your Full Name *"
                            value={form.name}
                            onChange={handleChange('name')}
                            className={`input-luxury !pl-10 ${errors.name ? '!border-red-400/70' : ''}`}
                          />
                        </div>
                        {errors.name && (
                          <p className="mt-1.5 text-xs text-red-300">{errors.name}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="res-phone" className="sr-only">
                          Phone Number
                        </label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                          <input
                            id="res-phone"
                            type="tel"
                            placeholder="Phone Number *"
                            value={form.phone}
                            onChange={handleChange('phone')}
                            className={`input-luxury !pl-10 ${errors.phone ? '!border-red-400/70' : ''}`}
                          />
                        </div>
                        {errors.phone && (
                          <p className="mt-1.5 text-xs text-red-300">{errors.phone}</p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="res-email" className="sr-only">
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                          <input
                            id="res-email"
                            type="email"
                            placeholder="Email Address (for email confirmation) *"
                            value={form.email}
                            onChange={handleChange('email')}
                            className={`input-luxury !pl-10 ${errors.email ? '!border-red-400/70' : ''}`}
                          />
                        </div>
                        {errors.email && (
                          <p className="mt-1.5 text-xs text-red-300">{errors.email}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="res-date" className="sr-only">
                          Reservation Date
                        </label>
                        <div className="relative">
                          <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                          <input
                            id="res-date"
                            type="date"
                            min={getTodayIso()}
                            value={form.date}
                            onChange={handleChange('date')}
                            className={`input-luxury !pl-10 ${errors.date ? '!border-red-400/70' : ''}`}
                          />
                        </div>
                        {errors.date && (
                          <p className="mt-1.5 text-xs text-red-300">{errors.date}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="res-time" className="sr-only">
                          Reservation Time
                        </label>
                        <div className="relative">
                          <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                          <select
                            id="res-time"
                            value={form.time}
                            onChange={handleChange('time')}
                            className={`input-luxury !pl-10 appearance-none ${errors.time ? '!border-red-400/70' : ''}`}
                          >
                            {TIME_SLOTS.map((slot) => (
                              <option
                                key={slot}
                                value={slot}
                                className="bg-obsidian-card text-cream"
                              >
                                {slot}
                              </option>
                            ))}
                          </select>
                        </div>
                        {errors.time && (
                          <p className="mt-1.5 text-xs text-red-300">{errors.time}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="res-guests" className="sr-only">
                          Number of Guests
                        </label>
                        <div className="relative">
                          <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                          <select
                            id="res-guests"
                            value={form.guests}
                            onChange={handleChange('guests')}
                            className={`input-luxury !pl-10 appearance-none ${errors.guests ? '!border-red-400/70' : ''}`}
                          >
                            {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => (
                              <option
                                key={num}
                                value={num}
                                className="bg-obsidian-card text-cream"
                              >
                                {num} {num === 1 ? 'Person' : 'People'}
                              </option>
                            ))}
                          </select>
                        </div>
                        {errors.guests && (
                          <p className="mt-1.5 text-xs text-red-300">{errors.guests}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="res-seating" className="sr-only">
                          Seating Preference
                        </label>
                        <div className="relative">
                          <Armchair className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                          <select
                            id="res-seating"
                            value={form.seating}
                            onChange={handleChange('seating')}
                            className="input-luxury !pl-10 appearance-none"
                          >
                            {SEATING_OPTIONS.map((opt) => (
                              <option
                                key={opt}
                                value={opt}
                                className="bg-obsidian-card text-cream"
                              >
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="res-requests" className="sr-only">
                          Special Requests
                        </label>
                        <textarea
                          id="res-requests"
                          rows={3}
                          placeholder="Special requests, allergies, celebrations, or dish preferences..."
                          value={form.specialRequests}
                          onChange={handleChange('specialRequests')}
                          className="input-luxury resize-none"
                        />
                      </div>
                    </div>

                    {/* Dual booking CTAs: Online + WhatsApp */}
                    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn-luxury-solid w-full disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Confirming...
                          </>
                        ) : (
                          'Confirm Reservation'
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleWhatsAppBooking}
                        className="inline-flex w-full items-center justify-center gap-2 border border-emerald-400/55 bg-emerald-600/15 px-5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-200 transition-all duration-300 hover:bg-emerald-500 hover:text-obsidian"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Reserve via WhatsApp
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Side Info Panel */}
            <div className="pattern-gold relative flex flex-col justify-center bg-obsidian-card p-8 text-center sm:p-11 lg:col-span-4 border-t lg:border-t-0 lg:border-l border-gold/20">
              <div className="absolute inset-0 bg-obsidian-card/85" aria-hidden="true" />
              <div className="relative z-10 flex flex-col items-center">
                <h3 className="font-serif text-4xl text-cream">Contact Us</h3>
                <DiamondDivider className="my-5" />

                <span className="text-[11px] font-semibold uppercase tracking-[0.26em] text-cream-muted">
                  Booking Request
                </span>
                <a
                  href={RESTAURANT_INFO.phoneHref}
                  className="mt-1.5 font-serif text-3xl text-gold transition-colors hover:text-gold-light"
                >
                  {RESTAURANT_INFO.phone}
                </a>

                <div className="my-6 h-2 w-2 rotate-45 border border-gold/60" />

                <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cream">
                  Location
                </span>
                <p className="mt-1.5 text-sm leading-relaxed text-silver">
                  {RESTAURANT_INFO.addressLine1}
                  <br />
                  {RESTAURANT_INFO.addressLine2}
                </p>

                <div className="my-5 h-px w-16 bg-gold/20" />

                <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cream">
                  Breakfast &amp; Brunch
                </span>
                <p className="mt-1 text-sm text-silver">
                  {RESTAURANT_INFO.hours.breakfast}
                </p>

                <span className="mt-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-cream">
                  Lunch Service
                </span>
                <p className="mt-1 text-sm text-silver">
                  {RESTAURANT_INFO.hours.lunch}
                </p>

                <span className="mt-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-cream">
                  Dinner Service
                </span>
                <p className="mt-1 text-sm text-silver">
                  {RESTAURANT_INFO.hours.dinner}
                </p>

                <p className="mt-7 border-t border-gold/15 pt-5 font-serif italic text-base text-gold-light/85">
                  Instant WhatsApp concierge responses daily 9 AM – 10 PM.
                </p>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
