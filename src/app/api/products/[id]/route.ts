import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { promises as fs } from 'fs';
import path from 'path';

const dataFilePath = path.join(process.cwd(), 'products.json');

async function getProducts() {
  try {
    const data = await fs.readFile(dataFilePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const products = await getProducts();
    const filteredProducts = products.filter((p: any) => p.id !== id);
    
    if (products.length === filteredProducts.length) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    
    await fs.writeFile(dataFilePath, JSON.stringify(filteredProducts, null, 2));
    
    return NextResponse.json({ message: 'Product deleted' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    // For simplicity, we assume PUT receives JSON body (no image updates for now, or just URLs)
    // If they want image updates, they could delete and re-add or we could parse formData again.
    // Let's support formData to allow image updates just like POST.
    
    const contentType = request.headers.get('content-type') || '';
    let updatedData: any = {};

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      
      updatedData.name = formData.get('name') as string;
      updatedData.description = formData.get('description') as string;
      updatedData.price = parseFloat(formData.get('price') as string);
      updatedData.category = formData.get('category') as string;
      updatedData.sizes = JSON.parse(formData.get('sizes') as string || '[]');
      updatedData.colors = JSON.parse(formData.get('colors') as string || '[]');
      updatedData.inStock = formData.get('inStock') === 'true';
      updatedData.featured = formData.get('featured') === 'true';
      
      const imageFiles = formData.getAll('images') as File[];
      const imageUrls: string[] = [];
      
      for (const file of imageFiles) {
        if (file && file.name) {
          const bytes = await file.arrayBuffer();
          const buffer = Buffer.from(bytes);
          const uploadDir = path.join(process.cwd(), 'public', 'uploads');
          await fs.mkdir(uploadDir, { recursive: true });
          const filename = `${Date.now()}-${file.name.replace(/\\s+/g, '-')}`;
          const filepath = path.join(uploadDir, filename);
          await fs.writeFile(filepath, buffer);
          imageUrls.push(`/uploads/${filename}`);
        }
      }
      
      const imageUrlStrings = formData.getAll('imageUrlStrings') as string[];
      if (imageUrlStrings.length > 0) {
        imageUrls.push(...imageUrlStrings.filter(url => url.trim() !== ''));
      }

      if (imageUrls.length > 0) {
        updatedData.images = imageUrls;
      }
    } else {
      updatedData = await request.json();
    }

    const products = await getProducts();
    const index = products.findIndex((p: any) => p.id === id);
    
    if (index === -1) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    
    products[index] = { ...products[index], ...updatedData };
    
    await fs.writeFile(dataFilePath, JSON.stringify(products, null, 2));
    
    return NextResponse.json(products[index]);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}
