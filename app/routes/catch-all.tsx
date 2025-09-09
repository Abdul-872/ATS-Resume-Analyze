import type { Route } from "./+types/catch-all";

export function loader({ request }: Route.LoaderArgs) {
    const url = new URL(request.url);
    
    // Handle Chrome DevTools requests with a simple OK response
    if (url.pathname.includes('.well-known') || 
        url.pathname.includes('devtools') ||
        url.pathname.includes('favicon.ico')) {
        return new Response("OK", { status: 200 });
    }
    
    // For all other unknown routes, return 404
    throw new Response("Not Found", { status: 404 });
}

export default function CatchAll() {
    return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
                <h1 className="text-2xl font-bold mb-4">Page Not Found</h1>
                <p className="text-gray-600">The page you're looking for doesn't exist.</p>
                <a href="/" className="text-blue-500 hover:underline mt-4 inline-block">
                    Go back to home
                </a>
            </div>
        </div>
    );
}
