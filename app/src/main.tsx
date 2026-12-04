import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/newsreader"
import "@fontsource-variable/instrument-sans"
import "./styles.css"
import App from "./App"
import { CasualProvider } from "./store"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CasualProvider>
      <App />
    </CasualProvider>
  </StrictMode>,
)
