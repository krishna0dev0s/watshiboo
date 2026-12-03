import { useState } from "react";
import { unwrapActionResult } from "@/lib/action-client";

const useFetch = (cb) => {
  const [data, setData] = useState(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fn = async (...args) => {
    try {
      setLoading(true);
      setError(null);
      setData(undefined);

      // Server actions report user-facing failures as { ok: false, error }.
      const response = unwrapActionResult(await cb(...args));
      
      if (!response) {
        throw new Error("Server response was empty");
      }

      setData(response);
      return response; // Return the response for immediate use
    } catch (error) {
      setError(error);
      // Let the component handle the error display
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, fn, setData };
};

export default useFetch;
