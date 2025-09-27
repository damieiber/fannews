import { NextResponse } from 'next/server';
import { generateAISummary, generateEphemerisDetail } from '@/lib/aiService';

export async function GET() {
  try {
    console.log('🧪 Testing Gemini API...');

    // Test 1: Generate AI summary for a news article
    const testTitle = 'River Plate fichó un nuevo defensor central para el próximo torneo';
    const testDescription =
      'El club millonario cerró la incorporación de un zaguero europeo con experiencia en Champions League. El jugador llegará en las próximas 48 horas y se sumará al plantel para la pretemporada.';

    console.log('📰 Testing news summary generation...');
    const summary = await generateAISummary(testTitle, testDescription);

    // Test 2: Generate ephemeris detail
    console.log('📅 Testing ephemeris detail generation...');
    const ephemerisDetail = await generateEphemerisDetail('Copa Libertadores 1996 - River Plate campeón', '1996-06-26');

    return NextResponse.json({
      success: true,
      tests: {
        newsSummary: {
          input: { title: testTitle, description: testDescription },
          output: summary,
        },
        ephemerisDetail: {
          input: { title: 'Copa Libertadores 1996 - River Plate campeón', date: '1996-06-26' },
          output: ephemerisDetail,
        },
      },
      message: 'Gemini API tests completed successfully!',
    });
  } catch (error) {
    console.error('❌ Gemini API test failed:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        message: 'Gemini API test failed',
      },
      { status: 500 }
    );
  }
}
