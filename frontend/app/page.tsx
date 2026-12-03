"use client";

import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";

import { useEffect, useMemo, useState, type FormEvent } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8002";

interface ShoppingProduct {
  title?: string | null;
  price?: string | null;
  extracted_price?: number | null;
  source?: string | null;
  image?: string | null;
  product_link?: string | null;
  rating?: number | string | null;
  reviews?: number | string | null;
  delivery?: string | null;
}

interface SearchResponse {
  status?: string;
  query?: string;
  total_results?: number;
  products?: ShoppingProduct[];
}

interface ProductAnalysis {
  product_name?: string;
  search_query?: string;
  [key: string]: unknown;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [product, setProduct] = useState<ProductAnalysis | null>(null);
  const [shoppingProducts, setShoppingProducts] = useState<ShoppingProduct[]>([]);
  const [wishlist, setWishlist] = useState<ShoppingProduct[]>([]);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [wishlistLoaded, setWishlistLoaded] = useState(false);

  // Load saved wishlist items once when the page opens.
  useEffect(() => {
    try {
      const savedItems = window.localStorage.getItem("product-assistant-wishlist");
      if (savedItems) {
        const parsedItems: unknown = JSON.parse(savedItems);
        if (Array.isArray(parsedItems)) {
          setWishlist(parsedItems as ShoppingProduct[]);
        }
      }
    } catch {
      // Ignore invalid or unavailable browser storage.
    } finally {
      setWishlistLoaded(true);
    }
  }, []);

  // Keep wishlist items between browser refreshes.
  useEffect(() => {
    if (!wishlistLoaded) return;
    try {
      window.localStorage.setItem("product-assistant-wishlist", JSON.stringify(wishlist));
    } catch {
      setMessage("Unable to save wishlist in this browser.");
    }
  }, [wishlist, wishlistLoaded]);

  function getWishlistKey(item: ShoppingProduct) {
    return item.product_link || `${item.title || "unknown"}-${item.source || "store"}`;
  }

  function isInWishlist(item: ShoppingProduct) {
    const itemKey = getWishlistKey(item);
    return wishlist.some((savedItem) => getWishlistKey(savedItem) === itemKey);
  }

  function toggleWishlist(item: ShoppingProduct) {
    setWishlist((currentItems) => {
      const itemKey = getWishlistKey(item);
      const alreadySaved = currentItems.some(
        (savedItem) => getWishlistKey(savedItem) === itemKey
      );

      if (alreadySaved) {
        return currentItems.filter((savedItem) => getWishlistKey(savedItem) !== itemKey);
      }

      return [...currentItems, item];
    });
  }

  function removeFromWishlist(item: ShoppingProduct) {
    const itemKey = getWishlistKey(item);
    setWishlist((currentItems) =>
      currentItems.filter((savedItem) => getWishlistKey(savedItem) !== itemKey)
    );
  }

  const lowestPrice = useMemo(() => {
    const prices = shoppingProducts
      .map((item) => item.extracted_price)
      .filter((price): price is number => typeof price === "number" && Number.isFinite(price));

    return prices.length > 0 ? Math.min(...prices) : null;
  }, [shoppingProducts]);

  async function searchShoppingProducts(searchQuery: string) {
    const cleanedQuery = searchQuery.trim();

    if (!cleanedQuery) {
      setMessage("Please enter a product name to search.");
      return;
    }

    setLoading(true);
    setMessage("Searching shopping websites...");
    setShoppingProducts([]);

    try {
      const response = await fetch(`${API_URL}/api/products/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: cleanedQuery }),
      });

      const data: SearchResponse & { detail?: string } = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Product search failed.");
      }

      const results = Array.isArray(data.products) ? data.products : [];
      setShoppingProducts(results);
      setMessage(
        results.length > 0
          ? `Found ${results.length} shopping results.`
          : "No shopping results found. Try another product name."
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to search products.");
    } finally {
      setLoading(false);
    }
  }

  async function searchProduct(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    await searchShoppingProducts(query);
  }

  async function uploadImage() {
    if (!selectedFile) {
      setMessage("Please select a product image first.");
      return;
    }

    setLoading(true);
    setMessage("Uploading image...");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const uploadResponse = await fetch(`${API_URL}/api/products/upload-image`, {
        method: "POST",
        body: formData,
      });

      const uploadData = await uploadResponse.json();

      if (!uploadResponse.ok) {
        throw new Error(uploadData.detail || "Image upload failed.");
      }

      const filename =
        uploadData.filename ||
        uploadData.file_name ||
        uploadData.data?.filename;

      if (!filename || typeof filename !== "string") {
        throw new Error("Image uploaded, but the backend did not return a filename.");
      }

      setMessage("Image uploaded. AI is identifying the product...");

      const analyzeResponse = await fetch(`${API_URL}/api/products/analyze-image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename }),
      });

      const analyzeData = await analyzeResponse.json();

      if (!analyzeResponse.ok) {
        throw new Error(analyzeData.detail || "Product analysis failed.");
      }

      const productData = analyzeData.product as ProductAnalysis | undefined;

      if (!productData) {
        throw new Error("The AI analysis response did not contain product details.");
      }

      setProduct(productData);
      setMessage("Product identified successfully. Searching shopping offers...");

      const generatedQuery =
        productData.search_query ||
        productData.product_name ||
        selectedFile.name.replace(/\.[^/.]+$/, "");

      setQuery(generatedQuery);
      await searchShoppingProducts(generatedQuery);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Product analysis failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#050B18] text-white">
      {/* FINDIVO AI NAVIGATION BAR */}
<nav className="sticky top-0 z-50 border-b border-white/10 bg-[#050B18]/95 backdrop-blur-md">
  <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">

    {/* LOGO */}
    <a href="#top" className="text-xl font-bold tracking-wide text-white">
      <span className="text-blue-400">Findivo</span> AI
    </a>

    {/* NAVIGATION */}
    <div className="flex items-center gap-3 sm:gap-5 text-sm">

      <a
        href="#top"
        className="hidden sm:inline text-gray-300 hover:text-white"
      >
        Home
      </a>

      <a
        href="#explore"
        className="hidden sm:inline text-gray-300 hover:text-white"
      >
        Explore
      </a>

      {/* WISHLIST */}
      <button
        type="button"
        onClick={() => setWishlistOpen((open) => !open)}
        className="rounded-xl border border-blue-500/40 bg-blue-500/10 px-3 py-2 font-semibold text-white hover:bg-blue-500/20"
      >
        ♡ Wishlist ({wishlist.length})
      </button>

      {/* WHEN USER IS LOGGED OUT */}
      <Show when="signed-out">
        <div className="flex items-center gap-3">
          <SignInButton mode="modal">
            <button className="rounded-xl border border-white/20 px-4 py-2 text-white hover:bg-white/10">
              Login
            </button>
          </SignInButton>

          <SignUpButton mode="modal">
            <button className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700">
              Sign Up
            </button>
          </SignUpButton>
        </div>
      </Show>

      <Show when="signed-in">
        <UserButton />
      </Show>
      </div>
    </div>
  </nav>
      {/* HERO AND TEXT SEARCH */}
      <section id="top" className="max-w-6xl mx-auto px-6 pt-16 pb-8 text-center">
        <p className="text-blue-400 uppercase tracking-[0.25em] text-sm">
          AI-powered shopping assistant
        </p>
        <h1 className="text-4xl md:text-6xl font-bold mt-4">
          Find it. Compare it. <span className="text-blue-400">Buy smarter.</span>
        </h1>
        <p className="text-gray-400 max-w-2xl mx-auto mt-5">
          Upload a product image or search by name to compare available shopping offers.
        </p>

        <form onSubmit={searchProduct} className="max-w-3xl mx-auto mt-10 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search for a shirt, shoes, phone..."
            className="flex-1 rounded-xl bg-white/10 border border-white/15 px-5 py-4 outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-blue-600 hover:bg-blue-500 px-8 py-4 font-semibold disabled:opacity-50"
          >
            {loading ? "Please wait..." : "Search Products"}
          </button>
        </form>
      </section>

      {/* WISHLIST PANEL */}
      {wishlistOpen && (
        <section className="max-w-6xl mx-auto px-6 pb-8">
          <div className="rounded-2xl border border-blue-500/30 bg-white/5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <p className="text-blue-400 text-sm uppercase tracking-widest">Your saved items</p>
                <h2 className="text-2xl font-bold mt-1">My Wishlist ({wishlist.length})</h2>
              </div>
              <button
                type="button"
                onClick={() => setWishlistOpen(false)}
                className="rounded-lg border border-white/15 px-3 py-2 text-sm text-gray-300 hover:bg-white/10"
              >
                Close
              </button>
            </div>

            {wishlist.length === 0 ? (
              <p className="text-gray-400">Your wishlist is empty. Use the ♡ Save button on a product to keep it here.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {wishlist.map((item, index) => (
                  <div
                    key={`${getWishlistKey(item)}-${index}`}
                    className="flex gap-4 rounded-xl border border-white/10 bg-[#080F20] p-4"
                  >
                    <div className="h-20 w-20 shrink-0 rounded-lg bg-white p-2 flex items-center justify-center">
                      {item.image ? (
                        <img src={item.image} alt={item.title || "Saved product"} className="max-h-full max-w-full object-contain" />
                      ) : (
                        <span className="text-xs text-gray-500">No image</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-blue-400">{item.source || "Shopping website"}</p>
                      <p className="mt-1 text-sm font-semibold line-clamp-2">{item.title || "Saved product"}</p>
                      <p className="mt-1 font-bold">{item.price || "Price unavailable"}</p>
                      <div className="mt-2 flex flex-wrap gap-3 text-xs">
                        {item.product_link && (
                          <a href={item.product_link} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300">View product</a>
                        )}
                        <button type="button" onClick={() => removeFromWishlist(item)} className="text-red-400 hover:text-red-300">Remove</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* IMAGE UPLOAD AND AI ANALYSIS */}
      <section className="max-w-6xl mx-auto px-6 py-10">
        <div className="border border-dashed border-blue-500/50 rounded-2xl p-8 md:p-10 bg-blue-500/5 text-center">
          <h2 className="text-xl font-semibold">Search using Product Image</h2>
          <p className="text-gray-400 mt-3">
            Upload a JPG, PNG, or WEBP image (maximum 10 MB).
          </p>

          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;

              if (file.size > 10 * 1024 * 1024) {
                setMessage("Image size must be less than 10 MB.");
                event.target.value = "";
                return;
              }

              setSelectedFile(file);
              setImagePreview(URL.createObjectURL(file));
              setMessage("");
              setProduct(null);
              setShoppingProducts([]);
            }}
            className="mt-6 block mx-auto max-w-full text-sm text-gray-300"
          />

          {imagePreview && (
            <div className="mt-6">
              <img
                src={imagePreview}
                alt="Selected product"
                className="mx-auto w-48 h-48 object-contain rounded-xl border border-white/20 bg-white/5"
              />
            </div>
          )}

          {selectedFile && (
            <p className="mt-3 text-sm text-green-400">
              Selected: {selectedFile.name}
            </p>
          )}

          <button
            type="button"
            onClick={uploadImage}
            disabled={!selectedFile || loading}
            className="mt-6 bg-white text-black px-8 py-3 rounded-xl font-semibold hover:bg-gray-200 disabled:opacity-50"
          >
            {loading ? "Analyzing..." : "Analyze Product"}
          </button>
        </div>

        {/* STATUS MESSAGE */}
        {message && (
          <div className="mt-8 p-5 rounded-xl bg-white/5 border border-white/10 text-left" role="status">
            <h3 className="text-blue-400 font-semibold mb-2">Status</h3>
            <p className="text-gray-300">{message}</p>
          </div>
        )}

        {/* AI PRODUCT ANALYSIS */}
        {product && (
          <div className="mt-8 p-6 rounded-xl bg-white/5 border border-blue-500/30 text-left">
            <h3 className="text-2xl font-bold text-blue-400 mb-5">
              AI Product Analysis
            </h3>

            {Object.entries(product).map(([key, value]) => (
              <div
                key={key}
                className="flex flex-col sm:flex-row justify-between gap-2 border-b border-white/10 py-3"
              >
                <span className="text-gray-400 capitalize">
                  {key.replaceAll("_", " ")}
                </span>
                <span className="text-white break-words">
                  {value === null || value === undefined
                    ? "Not identified"
                    : typeof value === "object"
                      ? JSON.stringify(value)
                      : String(value)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SHOPPING RESULTS */}
      {shoppingProducts.length > 0 && (
        <section className="max-w-6xl mx-auto px-6 py-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
            <div>
              <p className="text-blue-400 uppercase tracking-widest text-sm">
                Shopping Comparison
              </p>
              <h2 className="text-3xl font-bold mt-2">Available Products</h2>
              <p className="text-gray-400 mt-2">
                Compare available shopping offers and prices.
              </p>
            </div>

            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl px-5 py-3">
              <p className="text-sm text-gray-400">Lowest available price</p>
              <p className="text-2xl font-bold text-green-400">
                {lowestPrice !== null
                  ? `₹${lowestPrice.toLocaleString("en-IN")}`
                  : "Not available"}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {shoppingProducts.map((item, index) => (
              <div
                key={`${item.product_link || item.title || "product"}-${index}`}
                className="relative bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-blue-500/60 transition"
              >
                <button
                  type="button"
                  onClick={() => toggleWishlist(item)}
                  aria-label={isInWishlist(item) ? "Remove from wishlist" : "Save to wishlist"}
                  className={`absolute right-3 top-3 z-20 rounded-full px-3 py-2 text-sm font-semibold shadow-lg transition ${
                    isInWishlist(item)
                      ? "bg-pink-500 text-white"
                      : "bg-black/70 text-white hover:bg-pink-500"
                  }`}
                >
                  {isInWishlist(item) ? "♥ Saved" : "♡ Save"}
                </button>

                {lowestPrice !== null && item.extracted_price === lowestPrice && (
                  <span className="absolute top-3 left-3 z-10 bg-green-500 text-black text-xs font-bold px-3 py-1 rounded-full">
                    LOWEST PRICE
                  </span>
                )}

                <div className="h-56 bg-white flex items-center justify-center p-4">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title || "Shopping product"}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span className="text-gray-500">No product image</span>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-blue-400 text-sm font-semibold">
                    {item.source || "Shopping website"}
                  </p>
                  <h3 className="font-semibold mt-2 line-clamp-2 min-h-12">
                    {item.title || "Product name unavailable"}
                  </h3>
                  <p className="text-2xl font-bold mt-4">
                    {item.price || "Price unavailable"}
                  </p>

                  {item.rating && (
                    <p className="text-yellow-400 text-sm mt-2">
                      ★ {item.rating}
                      {item.reviews ? ` (${item.reviews} reviews)` : ""}
                    </p>
                  )}

                  {item.delivery && (
                    <p className="text-gray-400 text-sm mt-2">{item.delivery}</p>
                  )}

                  {item.product_link ? (
                    <a
                      href={item.product_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-center mt-5 bg-blue-600 hover:bg-blue-500 rounded-xl py-3 font-semibold transition"
                    >
                      View Product →
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="block w-full mt-5 bg-gray-600 rounded-xl py-3 font-semibold opacity-50"
                    >
                      Link unavailable
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FEATURES */}
      <section
        id="explore"
        className="max-w-6xl mx-auto grid md:grid-cols-3 gap-6 px-6 py-24"
      >
        {[
          ["AI Product Analysis", "Identify products using artificial intelligence."],
          ["Smart Price Comparison", "Compare product prices across shopping platforms."],
          ["Personal Wishlist", "Save your favourite products in one place."],
        ].map(([title, description]) => (
          <div
            key={title}
            className="p-8 rounded-2xl bg-white/5 border border-white/10 hover:border-blue-500/50 transition"
          >
            <h3 className="text-xl font-semibold text-blue-400">{title}</h3>
            <p className="text-gray-400 mt-4">{description}</p>
          </div>
        ))}
      </section>

      {/* FOOTER */}
      <footer className="text-center py-8 border-t border-white/10 text-gray-500">
        AI Product Analysis Assistant © 2026
      </footer>
    </main>
  );
}
