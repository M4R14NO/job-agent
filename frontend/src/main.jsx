import { createRoot } from "react-dom/client";
import { ChakraProvider } from "@chakra-ui/react";
import "./styles.css";
import App from "./App.jsx";
import { system } from "./theme";

const root = document.getElementById("root");
createRoot(root).render(
	<ChakraProvider value={system}>
		<App />
	</ChakraProvider>
);
