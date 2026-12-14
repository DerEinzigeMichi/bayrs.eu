import { renderToString } from "react-dom/server";
import App from "./App";

export function renderPage(page: string): string {
  return renderToString(<App initialPage={page} />);
}
