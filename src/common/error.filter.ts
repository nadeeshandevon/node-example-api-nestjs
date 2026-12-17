import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";
import type { Response } from "express";

// Keeps the original API's error shape: { message }
@Catch()
export class ErrorFilter implements ExceptionFilter {
  catch(err: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const status =
      err instanceof HttpException ? err.getStatus() : ((err as { status?: number }).status ?? 500);

    let message = (err as Error).message || "Server error";
    // Nest's default text for an unknown route
    if (status === 404 && message.startsWith("Cannot ")) message = "Not found";
    if (status >= 500) {
      console.error(err);
      message = "Server error";
    }

    res.status(status).json({ message });
  }
}
