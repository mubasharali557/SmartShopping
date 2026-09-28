import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { promises as fs } from 'fs';
import path from 'path';

const dataFilePath = path.join(process.cwd(), 'products.json');

// Helper to get products
async function getProducts() {
  try {
    const data = await fs.readFile(dataFilePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

// GET all products
export async function GET() {
  const products = await getProducts();
  return NextResponse.json(products);
}

// POST new product (supports multipart/form-data for image uploads)
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    
    // Parse fields
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const price = parseFloat(formData.get('price') as string);
    const category = formData.get('category') as string;
    const sizes = JSON.parse(formData.get('sizes') as string || '[]');
    const colors = JSON.parse(formData.get('colors') as string || '[]');
    const inStock = formData.get('inStock') === 'true';
    const featured = formData.get('featured') === 'true';
    
    // Handle images
    const imageFiles = formData.getAll('images') as File[];
    const imageUrls: string[] = [];
    
    for (const file of imageFiles) {
      if (file && file.name) {
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        
        // Ensure upload directory exists
        const uploadDir = path.join(process.cwd(), 'public', 'uploads');
        await fs.mkdir(uploadDir, { recursive: true });
        
        // Generate unique filename
        const filename = `${Date.now()}-${file.name.replace(/\\s+/g, '-')}`;
        const filepath = path.join(uploadDir, filename);
        
        await fs.writeFile(filepath, buffer);
        imageUrls.push(`/uploads/${filename}`);
      }
    }
    
    // Also accept plain URL strings for images if no file was uploaded
    const imageUrlStrings = formData.getAll('imageUrlStrings') as string[];
    if (imageUrlStrings.length > 0) {
      imageUrls.push(...imageUrlStrings.filter(url => url.trim() !== ''));
    }

    const newProduct = {
      id: `p${Date.now()}`,
      name,
      description,
      price,
      category,
      sizes,
      colors,
      inStock,
      featured,
      images: imageUrls.length > 0 ? imageUrls : ["https://images.unsplash.com/photo-1596755094514-f87e32f85e2c?q=80&w=800&auto=format&fit=crop"], // fallback image
    };

    const products = await getProducts();
    products.push(newProduct);
    
    await fs.writeFile(dataFilePath, JSON.stringify(products, null, 2));
    
    return NextResponse.json(newProduct, { status: 201 });
  } catch (error) {
    console.error('Error adding product:', error);
    return NextResponse.json({ error: 'Failed to add product' }, { status: 500 });
  }
}
