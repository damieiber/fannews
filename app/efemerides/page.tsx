'use client';

import { useEffect, useState } from 'react';
import { EfemeridesCard } from '@/components/cards/EfemeridesCard';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';

interface Efemeride {
  date: string;
  year: number;
  title: string;
  description: string;
  type: 'match' | 'birth' | 'title' | 'generic';
}

export default function EfemeridesPage() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [efemerides, setEfemerides] = useState<Efemeride[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedDate.getDate()).padStart(2, '0');
    const dateStr = `${month}-${day}`;

    setLoading(true);
    fetch(`/api/efemerides?date=${dateStr}`)
      .then((r) => r.json())
      .then((data) => {
        setEfemerides(data.efemerides || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error loading efemerides:', err);
        setLoading(false);
      });
  }, [selectedDate]);

  const goToPreviousDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 1);
    setSelectedDate(newDate);
  };

  const goToNextDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 1);
    setSelectedDate(newDate);
  };

  const goToToday = () => {
    setSelectedDate(new Date());
  };

  const isToday = () => {
    const today = new Date();
    return (
      selectedDate.getDate() === today.getDate() &&
      selectedDate.getMonth() === today.getMonth() &&
      selectedDate.getFullYear() === today.getFullYear()
    );
  };

  const formatSelectedDate = () => {
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return selectedDate.toLocaleDateString('es-AR', options);
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Efemérides de River Plate</h1>
      <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">Momentos históricos del club</p>

      {/* Date Navigation */}
      <div className="mb-8 bg-white dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={goToPreviousDay}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            aria-label="Día anterior"
          >
            <ChevronLeft className="w-6 h-6 text-gray-700 dark:text-gray-300" />
          </button>

          <div className="flex-1 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-gray-500" />
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white capitalize">{formatSelectedDate()}</h2>
            </div>
            {!isToday() && (
              <button
                onClick={goToToday}
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                Volver a hoy
              </button>
            )}
          </div>

          <button
            onClick={goToNextDay}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            aria-label="Día siguiente"
          >
            <ChevronRight className="w-6 h-6 text-gray-700 dark:text-gray-300" />
          </button>
        </div>
      </div>

      {/* Efemerides List */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl border border-gray-200 dark:border-gray-800 p-6 animate-pulse bg-white/40 dark:bg-gray-900/40">
              <div className="h-48 w-full bg-gray-300 dark:bg-gray-700 rounded-lg"></div>
            </div>
          ))}
        </div>
      )}

      {!loading && efemerides.length === 0 && (
        <div className="text-center py-16 bg-white dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-800">
          <p className="text-xl text-gray-500">No hay efemérides registradas para esta fecha.</p>
        </div>
      )}

      {!loading && efemerides.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {efemerides.map((efemeride, index) => (
            <EfemeridesCard key={index} efemeride={efemeride} isToday={isToday()} />
          ))}
        </div>
      )}
    </div>
  );
}
