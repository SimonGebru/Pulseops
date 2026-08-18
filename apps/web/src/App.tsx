import { useEffect, useState } from "react";

type ApiStatus = {
  status: string;
  service: string;
};

function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus | null>(null);

  useEffect(() => {
    const checkApi = async () => {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/health`);

      const data = await response.json();

      setApiStatus(data);
    };

    checkApi();
  }, []);

  return (
    <main>
      <h1>PulseOps</h1>

      <p>API status: {apiStatus ? apiStatus.status : "Checking..."}</p>
    </main>
  );
}

export default App;
