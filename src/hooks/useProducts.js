import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function load() {
      setLoading(true);

      const { data, error } = await supabase
        .from("products")
        .select(`
          id,
          name,
          code,
          unit,
          current_stock,
          min_stock
        `)
        .eq("is_active", true)
        .order("code");

      if (!mounted) return;

      if (error) {
        console.error(error);
        setError(error.message);
      } else {
        setProducts(data || []);
      }

      setLoading(false);
    }

    load();

    return () => {
      mounted = false;
    };
  }, []);

  return { products, loading, error };
}
