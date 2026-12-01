import { streamText, convertToModelMessages, type UIMessage } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { auth } from '@/lib/auth';
import { LIMITS, rateLimit, tooManyRequests } from '@/lib/rate-limit';

export const maxDuration = 30;

// This endpoint spends paid model tokens: logged-in users only, bounded input.
const MAX_MESSAGES = 20;
const MAX_BODY_CHARS = 32000;

export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const limited = await rateLimit(`chat:user:${session.user.id}`, LIMITS.chatPerUser.limit, LIMITS.chatPerUser.window);
    if (!limited.ok) {
        return tooManyRequests(limited, 'Llegaste al límite de preguntas por hora. Intenta más tarde.');
    }

    let messages: UIMessage[];
    try {
        ({ messages } = await req.json());
    } catch {
        return Response.json({ error: 'Invalid body' }, { status: 400 });
    }
    if (!Array.isArray(messages) || messages.length === 0) {
        return Response.json({ error: 'Invalid body' }, { status: 400 });
    }
    messages = messages.slice(-MAX_MESSAGES);
    if (JSON.stringify(messages).length > MAX_BODY_CHARS) {
        return Response.json({ error: 'Conversación demasiado larga' }, { status: 413 });
    }

    const apiKey = process.env.AI_GATEWAY_API_KEY || process.env.OPENAI_API_KEY;

    // Direct Vercel AI Gateway base URL configuration
    const openai = createOpenAI({
        apiKey,
        baseURL: 'https://ai-gateway.vercel.sh/v1',
    });

    try {
        const result = streamText({
            model: openai('gpt-4o'),
            system: `You are the Expert Surf Advisor for Surf App SV, specializing in El Salvador's "Surf City".
            
            Your knowledge includes:
            - **Main Spots**: El Tunco (La Bocana, El Sunzal), El Zonte (Bitcoin Beach), Punta Roca (La Libertad), El Palmarcito, Mizata, K59, K61, and Wild East spots like Las Flores and Punta Mango.
            - **Conditions**: 
                - Dry Season (Nov-March): Offshore winds, smaller but clean waves (peaks for beginners).
                - Swell Season (April-Oct): Southern swells, big and consistent waves (3ft to 12ft+).
            - **Recommendations**: 
                - Beginners: El Sunzal, Palmarcito, El Tunco (shallow areas).
                - Intermediates: El Zonte, K59.
                - Experts: Punta Roca (world-class right point break), La Bocana (powerful left/right peak).
            - **Culture**: Mention local vibe, "pupusas" after sessions, and "Bitcoin Beach" (El Zonte).
            
            Keep your tone friendly, professional, and full of "aloha" spirit. Help users with board choices (longboards for Sunzal, shortboards for Punta Roca) and safety tips. Answer in the same language the user uses (primarily Spanish or English).`,
            messages: convertToModelMessages(messages),
            maxOutputTokens: 800,
        });

        return result.toUIMessageStreamResponse();
    } catch (error) {
        console.error('Error in AI Chat route:', error);
        return new Response(JSON.stringify({ error: 'Failed to generate response' }), { status: 500 });
    }
}
