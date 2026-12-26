import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from "@nestjs/common";
import { map, type Observable } from "rxjs";

export const RAW_RESPONSE = Symbol("RAW_RESPONSE");

export interface RawResponseEnvelope {
  [RAW_RESPONSE]: true;
  payload: unknown;
}

export function rawResponse(payload: unknown): RawResponseEnvelope {
  return { [RAW_RESPONSE]: true, payload };
}

/** Same envelope as the ecosystem's backends: `{ success: true, data }`. */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((data) => {
        if (
          data &&
          typeof data === "object" &&
          RAW_RESPONSE in (data as Record<symbol, unknown>)
        ) {
          return (data as RawResponseEnvelope).payload;
        }
        return { success: true, data };
      }),
    );
  }
}
