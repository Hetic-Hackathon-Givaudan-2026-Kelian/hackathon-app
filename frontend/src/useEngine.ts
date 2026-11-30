import { useEffect, useState } from "react";

export type Engine = "pydantic_ai" | "data_api" | "cache";

let request: Promise<Engine | null> | null = null;

function fetchEngine(): Promise<Engine | null> {
  request ??= fetch("/health")
    .then((r) => (r.ok ? r.json() : null))
    .then((body: { engine?: Engine } | null) => body?.engine ?? null)
    .catch(() => null);
  return request;
}

export function useEngine(): Engine | null {
  const [engine, setEngine] = useState<Engine | null>(null);

  useEffect(() => {
    let active = true;
    fetchEngine().then((e) => {
      if (active) setEngine(e);
    });
    return () => {
      active = false;
    };
  }, []);

  return engine;
}
