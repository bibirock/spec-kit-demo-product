import { SkuSelector } from "./components/SkuSelector";
import { ProductData } from "./data/product";
import "./App.css";

function App() {
  return (
    <div className="app">
      <h1>SKU 選擇器展示</h1>
      <SkuSelector product={ProductData} />
    </div>
  );
}

export default App;
