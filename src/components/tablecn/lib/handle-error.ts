// Duck-typed on error.name: this file reaches client bundles, which must not import the Prisma runtime.
/**
 * Extracts a user-friendly error message from various error types
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.name === "PrismaClientKnownRequestError") {
    switch ((error as Error & { code?: string }).code) {
      case "P2002":
        return "A record with this value already exists";
      case "P2025":
        return "Record not found";
      case "P2003":
        return "Foreign key constraint failed";
      default:
        return `Database error: ${error.message}`;
    }
  }

  if (error instanceof Error && error.name === "PrismaClientValidationError") {
    return "Invalid data provided";
  }

  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  return "An unexpected error occurred";
}
