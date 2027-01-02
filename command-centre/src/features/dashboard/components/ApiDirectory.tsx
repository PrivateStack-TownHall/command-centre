import { BookOpen, ChevronDown, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";

import { APPLICATION_CONFIG, type ApplicationId } from "@/features/applications/config/application.config";
import type { BffApplication } from "@/features/bff/types/bff.type";
import { getBrandTheme } from "@/lib/brand-theme.config";

interface ApiDirectoryProps {
  applications: BffApplication[];
}

export default function ApiDirectory({ applications }: ApiDirectoryProps) {
  const services = applications.flatMap(({ id, deployed }) => {
    const config = APPLICATION_CONFIG[id as ApplicationId];
    const url = config?.app.url.trim().replace(/\/+$/, "");
    if (!deployed || !url) return [];

    const routes = new Set([
      ...config.resources.filter((r) => !r.requiresAuth).map((r) => r.endpoint),
      ...Object.values(config.publicEndpoints ?? {}),
      config.healthEndpoint,
      config.statsEndpoint,
    ].filter((path): path is string => Boolean(path)));

    return [{ id, url, routes: [...routes], path: config.app.path, docs: config.docsEndpoint ?? "/api" }];
  });

  if (!services.length) return null;

  return (
    <section className="cc-card p-5" aria-labelledby="api-directory">
      <div className="mb-4 flex items-center gap-2">
        <h2 id="api-directory" className="text-base font-bold text-slate-900">
          API Endpoints
        </h2>
        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
          {services.length} services
        </span>
      </div>

      <div className="grid items-start gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {services.map(({ id, url, path, routes, docs }) => {
          const brand = getBrandTheme(id);
          return (
            <article key={id} className="min-w-0 overflow-hidden rounded-xl border border-slate-200">
              <Link to={path} className="group block">
                <img
                  src={`/buildings/${id}.webp`}
                  alt=""
                  loading="lazy"
                  className="aspect-[2/1] w-full object-cover"
                />
                <h3 className="mx-3 mt-3 text-sm font-bold text-slate-900 group-hover:text-blue-700">
                  {brand.name}
                </h3>
              </Link>
              <div className="px-3 pb-3">
                <p className="truncate text-xs text-slate-500" title={url}>
                  {url.replace(/^https?:\/\//, "")}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open API for ${brand.name}`}
                    className="inline-flex grow items-center justify-center gap-1 rounded-md border border-slate-200 px-1.5 py-2 text-slate-700 hover:bg-slate-50"
                  >
                    Open API <ExternalLink size={12} />
                  </a>
                  <a
                    href={url + docs}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Swagger / Docs for ${brand.name}`}
                    className="inline-flex grow items-center justify-center gap-1 rounded-md bg-[#0F2D6B] px-1.5 py-2 text-white hover:bg-[#163E90]"
                  >
                    <BookOpen size={12} /> Swagger / Docs
                  </a>
                </div>
                <details className="group mt-3 border-t border-slate-100 pt-2.5 text-xs">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-slate-600 hover:text-blue-700">
                    {routes.length} GET endpoints
                    <ChevronDown size={14} className="group-open:rotate-180" />
                  </summary>
                  <ul className="mt-2 max-h-52 overflow-y-auto">
                    {routes.map((route) => (
                      <li key={route}>
                        <a
                          href={url + route}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block break-all rounded-md py-1.5 font-mono text-[11px] text-blue-700 hover:underline"
                        >
                          {route}
                        </a>
                      </li>
                    ))}
                  </ul>
                </details>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
