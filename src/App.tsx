import { open } from "@tauri-apps/plugin-dialog";
import "./App.css";
import { invoke } from "@tauri-apps/api/core";
import { useState, useEffect } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { PhysicalSize } from "@tauri-apps/api/dpi";
import { Window } from "@tauri-apps/api/window";

function App() {
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [found, setFound] = useState<[string, string[]][]>([]);
  const [initialSize, setInitialSize] = useState<PhysicalSize | null>(null);

  useEffect(() => {
    const current = Window.getCurrent();
    current.innerSize().then((size) => {
      if (size.width > 0 && size.height > 0) {
        setInitialSize(size);
      }
    });
  }, []);

  useEffect(() => {
    const current = Window.getCurrent();
    if (found.length > 0) {
      current.setSize(new PhysicalSize(800, 600));
    } else if (initialSize) {
      current.setSize(initialSize);
    }
  }, [found, initialSize]);

  const findPath = async () => {
    try {
      setLoading(true);
      setError("");
      const selectedPath = await open({ directory: true });
      if (!selectedPath) {
        setLoading(false);
        return;
      }
      const res: {
        [key: string]: string[];
      } = await invoke("find_duplicates", {
        path: selectedPath,
      });
      const entries = Object.entries(res);
      if (entries.length === 0) {
        setError("중복된 파일이 없습니다.");
      } else {
        setFound(entries);
      }
      setLoading(false);
    } catch (e: any) {
      setLoading(false);
      setError(e.message);
    }
  };

  const handleBack = () => {
    setFound([]);
    setError("");
  };

  if (found.length !== 0) {
    return (
      <div className="container mx-auto p-4 h-screen flex flex-col">
        <div className="flex-shrink-0">
          <button
            className="bg-primary font-bold rounded-md cursor-pointer hover:bg-primary/70 transition-colors duration-300 px-5 py-2 mb-4"
            onClick={handleBack}
          >
            Back
          </button>
          <h1 className="text-2xl font-bold mb-4">Found Duplicate Files</h1>
        </div>
        <div className="overflow-auto flex-grow">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Hash
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  File Paths
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {found.map(([hash, paths]) => (
                <tr key={hash}>
                  <td
                    className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500"
                    title={hash}
                  >
                    {hash.substring(0, 12)}...
                  </td>
                  <td className="px-6 py-4 whitespace-normal text-sm text-gray-900">
                    <ul className="list-disc list-inside">
                      {paths.map((path) => (
                        <li key={path} className="mb-1 break-all">
                          {path}
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  return (
    <main className="w-screen h-screen flex flex-col items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <h1 className="text-md font-bold">Hyper Redundant File Finder</h1>
        <button
          className="bg-primary font-bold w-80 rounded-md cursor-pointer hover:bg-primary/70 transition-colors duration-300 px-5 py-2 flex justify-center"
          onClick={findPath}
        >
          {!isLoading ? (
            "폴더 선택"
          ) : (
            <svg
              className="text-gray-300 animate-spin"
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
            >
              <path
                d="M32 3C35.8083 3 39.5794 3.75011 43.0978 5.20749C46.6163 6.66488 49.8132 8.80101 52.5061 11.4939C55.199 14.1868 57.3351 17.3837 58.7925 20.9022C60.2499 24.4206 61 28.1917 61 32C61 35.8083 60.2499 39.5794 58.7925 43.0978C57.3351 46.6163 55.199 49.8132 52.5061 52.5061C49.8132 55.199 46.6163 57.3351 43.0978 58.7925C39.5794 60.2499 35.8083 61 32 61C28.1917 61 24.4206 60.2499 20.9022 58.7925C17.3837 57.3351 14.1868 55.199 11.4939 52.5061C8.801 49.8132 6.66487 46.6163 5.20749 43.0978C3.7501 39.5794 3 35.8083 3 32C3 28.1917 3.75011 24.4206 5.2075 20.9022C6.66489 17.3837 8.80101 14.1868 11.4939 11.4939C14.1868 8.80099 17.3838 6.66487 20.9022 5.20749C24.4206 3.7501 28.1917 3 32 3L32 3Z"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              ></path>
              <path
                d="M32 3C36.5778 3 41.0906 4.08374 45.1692 6.16256C49.2477 8.24138 52.7762 11.2562 55.466 14.9605C58.1558 18.6647 59.9304 22.9531 60.6448 27.4748C61.3591 31.9965 60.9928 36.6232 59.5759 40.9762"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-gray-900"
              ></path>
            </svg>
          )}
        </button>
        {error !== "" && (
          <p className="text-destructive text-xs w-80 text-center">{error}</p>
        )}
      </div>
    </main>
  );
}

export default App;
