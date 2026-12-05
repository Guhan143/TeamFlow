// FastAPI returns `detail` as a string for HTTP errors,
// but as an array of objects for 422 validation errors.
export function getErrorMessage(err, fallback = "Something went wrong.") {
  const detail = err?.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    const text = detail
      .map((item) => (item?.msg || "").replace(/^Value error, /, ""))
      .filter(Boolean)
      .join(" ");

    return text || fallback;
  }

  return fallback;
}