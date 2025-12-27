import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Login from "../Pages/Login/Login";
// import { supabase } from "../lib/supabase";
// import Login from "../../Pages/Login";

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return <div>Loading...</div>;

  if (!session) {
    return <Login />;
  }

  return children;
}
