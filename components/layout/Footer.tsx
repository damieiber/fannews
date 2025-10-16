import React from 'react';

export function Footer() {
  return (
    <footer className="bg-gray-100 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-12 py-8">
      <div className="container mx-auto px-4 text-center text-sm text-gray-500 dark:text-gray-400">
        <p>&copy; {new Date().getFullYear()} FanNews. Todos los derechos reservados.</p>
        <p className="mt-1">Un proyecto para fans, por un fan.</p>
      </div>
    </footer>
  );
}
