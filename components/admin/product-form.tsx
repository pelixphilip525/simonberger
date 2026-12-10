import { saveProduct } from "@/app/admin/actions";
import { btnPrimary } from "@/components/admin/ui";

type Category = { id: string; name: string };
type Product = {
  id: string;
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  material: string | null;
  widthCm: number | null;
  heightCm: number | null;
  depthCm: number | null;
  weightKg: number | null;
  year: number | null;
  editionInfo: string | null;
  availability: string;
  priceCents: number | null;
  featured: boolean;
  published: boolean;
  isUnique: boolean;
  shippingNotes: string;
  credit: string | null;
};

export function ProductForm({ categories, product }: { categories: Category[]; product?: Product }) {
  const price =
    product?.priceCents == null
      ? ""
      : (product.priceCents / 100).toFixed(product.priceCents % 100 ? 2 : 0);

  return (
    <form action={saveProduct} className="grid max-w-3xl gap-4 sm:grid-cols-2">
      {product && <input type="hidden" name="id" value={product.id} />}
      <label className="sm:col-span-2">
        <span className="label">Title</span>
        <input className="field" name="title" required defaultValue={product?.title} />
      </label>
      <label>
        <span className="label">Slug</span>
        <input className="field" name="slug" defaultValue={product?.slug} />
      </label>
      <label>
        <span className="label">Category</span>
        <select className="field" name="categoryId" defaultValue={product?.categoryId || categories[0]?.id}>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <label className="sm:col-span-2">
        <span className="label">Description</span>
        <textarea className="field min-h-32" name="description" defaultValue={product?.description} />
      </label>
      <label>
        <span className="label">Material</span>
        <input className="field" name="material" defaultValue={product?.material || ""} />
      </label>
      <label>
        <span className="label">Price USD, blank if on request</span>
        <input className="field" name="price" defaultValue={price} />
      </label>
      <label>
        <span className="label">Width cm</span>
        <input className="field" name="widthCm" defaultValue={product?.widthCm ?? ""} />
      </label>
      <label>
        <span className="label">Height cm</span>
        <input className="field" name="heightCm" defaultValue={product?.heightCm ?? ""} />
      </label>
      <label>
        <span className="label">Depth cm</span>
        <input className="field" name="depthCm" defaultValue={product?.depthCm ?? ""} />
      </label>
      <label>
        <span className="label">Weight kg</span>
        <input className="field" name="weightKg" defaultValue={product?.weightKg ?? ""} />
      </label>
      <label>
        <span className="label">Year</span>
        <input className="field" name="year" defaultValue={product?.year ?? ""} />
      </label>
      <label>
        <span className="label">Edition</span>
        <input className="field" name="editionInfo" defaultValue={product?.editionInfo || ""} />
      </label>
      <label>
        <span className="label">Availability</span>
        <select className="field" name="availability" defaultValue={product?.availability || "ON_REQUEST"}>
          <option value="ON_REQUEST">On request</option>
          <option value="AVAILABLE">Available</option>
          <option value="SOLD">Sold</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </label>
      <label>
        <span className="label">Photograph credit</span>
        <input className="field" name="credit" defaultValue={product?.credit || ""} />
      </label>
      <label className="sm:col-span-2">
        <span className="label">Shipping note</span>
        <input className="field" name="shippingNotes" defaultValue={product?.shippingNotes || ""} />
      </label>
      <label className="sm:col-span-2">
        <span className="label">Add a photograph</span>
        <input className="field" type="file" name="image" accept="image/*" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="featured" defaultChecked={product?.featured} /> Featured
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="published" defaultChecked={product?.published ?? true} /> Published
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="isUnique" defaultChecked={product?.isUnique ?? true} /> Unique work
      </label>
      <button type="submit" className={`${btnPrimary} sm:col-span-2`}>
        Save work
      </button>
    </form>
  );
}
