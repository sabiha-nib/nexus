"use client";
import { Button } from "@/components/ui";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) { return <div className="max-w-xl"><h1 className="text-3xl">This page could not load</h1><p className="mt-2 text-mute">Try again. If you changed records in the sandbox, reset it from the bar at the top of the page.</p><Button className="mt-5" onClick={reset}>Try again</Button></div>; }
