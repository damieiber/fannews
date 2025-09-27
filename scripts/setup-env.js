#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(query) {
  return new Promise((resolve) => rl.question(query, resolve));
}

async function setupEnvironment() {
  console.log('🚀 FanNews Setup - Configuración de Variables de Entorno\n');

  const envPath = '.env.local';

  // Check if .env.local already exists
  if (fs.existsSync(envPath)) {
    const overwrite = await question('⚠️  .env.local ya existe. ¿Sobrescribir? (y/N): ');
    if (overwrite.toLowerCase() !== 'y') {
      console.log('❌ Configuración cancelada');
      rl.close();
      return;
    }
  }

  console.log('📝 Configuración de Supabase:');
  const supabaseUrl = await question('NEXT_PUBLIC_SUPABASE_URL: ');
  const supabaseKey = await question('NEXT_PUBLIC_SUPABASE_ANON_KEY: ');

  console.log('\n🤖 Configuración de IA (opcional):');
  const geminiKey = await question('GOOGLE_AI_API_KEY (recomendado): ');
  const openaiKey = await question('OPENAI_API_KEY (fallback): ');

  console.log('\n🔐 Seguridad:');
  const cronSecret = await question('CRON_SECRET (string aleatorio): ');

  // Generate random CRON_SECRET if not provided
  const finalCronSecret = cronSecret || generateRandomString(32);

  // Create .env.local content
  const envContent = `# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=${supabaseUrl}
NEXT_PUBLIC_SUPABASE_ANON_KEY=${supabaseKey}

# AI APIs
GOOGLE_AI_API_KEY=${geminiKey}
OPENAI_API_KEY=${openaiKey}

# Cron Jobs Security
CRON_SECRET=${finalCronSecret}
`;

  try {
    fs.writeFileSync(envPath, envContent);
    console.log('\n✅ Archivo .env.local creado exitosamente!');

    console.log('\n📋 Próximos pasos:');
    console.log('1. Configurar base de datos: supabase db push');
    console.log('2. Inicializar datos: npm run init-db');
    console.log('3. Ejecutar aplicación: npm run dev');
    console.log('4. Probar ingesta: http://localhost:3000/api/ingest');

    if (!geminiKey && !openaiKey) {
      console.log('\n⚠️  Advertencia: No se configuraron APIs de IA. Se usarán resúmenes mock.');
    } else {
      console.log('\n🎉 IA configurada! Los resúmenes serán generados automáticamente.');
    }
  } catch (error) {
    console.error('❌ Error creando .env.local:', error.message);
  }

  rl.close();
}

function generateRandomString(length) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

setupEnvironment();
