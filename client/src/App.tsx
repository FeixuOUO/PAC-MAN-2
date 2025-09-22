import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PacManGame from "./components/PacManGame";
import "@fontsource/inter";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div style={{ width: '100vw', height: '100vh', backgroundColor: '#000', overflow: 'hidden' }}>
        <PacManGame />
      </div>
    </QueryClientProvider>
  );
}

export default App;
