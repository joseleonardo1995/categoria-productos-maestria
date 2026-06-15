import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductDto } from './dto/query-product.dto';
import { Product } from './entities/product.entity';
import { Category } from '../category/entities/category.entity';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    private readonly auditService: AuditService,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    const name = createProductDto.name.trim().toLowerCase();
    const duplicate = await this.productRepository.findOneBy({ name });
    if (duplicate) throw new ConflictException('El producto ya existe');

    const category = await this.categoryRepository.findOne({
      where: { id: createProductDto.categoryId, isActive: true },
    });
    if (!category) throw new BadRequestException('La categoría no existe o está inactiva');

    const product = this.productRepository.create({
      name,
      description: createProductDto.description?.trim(),
      price: createProductDto.price,
      stock: createProductDto.stock,
      imageUrl: createProductDto.imageUrl,
      category,
    });

    const saved = await this.productRepository.save(product);
    await this.auditService.log({
      eventType: 'CREATE',
      resource: 'products',
      resourceId: saved.id,
      method: 'POST',
      endpoint: '/products',
      statusCode: 201,
      message: 'Producto creado',
    });
    return saved;
  }

  async findAll(query: QueryProductDto): Promise<Product[]> {
    const where: any = { isActive: true };
    if (query.search) where.name = ILike(`%${query.search.trim().toLowerCase()}%`);
    if (query.categoryId) where.category = { id: query.categoryId };

    const products = await this.productRepository.find({
      where,
      relations: { category: true },
      order: { name: 'ASC' },
    });

    const filtered = products.filter((p) => {
      const price = Number(p.price);
      if (query.minPrice !== undefined && price < query.minPrice) return false;
      if (query.maxPrice !== undefined && price > query.maxPrice) return false;
      return true;
    });

    await this.auditService.log({
      eventType: 'ACCESS',
      resource: 'products',
      method: 'GET',
      endpoint: '/products',
      statusCode: 200,
      message: 'Listado de productos consultado',
    });
    return filtered;
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id, isActive: true },
      relations: { category: true },
    });
    if (!product) throw new NotFoundException('Producto no encontrado');

    await this.auditService.log({
      eventType: 'ACCESS',
      resource: 'products',
      resourceId: id,
      method: 'GET',
      endpoint: '/products/:id',
      statusCode: 200,
      message: 'Producto consultado',
    });
    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);

    if (updateProductDto.name) {
      const name = updateProductDto.name.trim().toLowerCase();
      const duplicate = await this.productRepository.findOneBy({ name });
      if (duplicate && duplicate.id !== id) throw new ConflictException('El producto ya existe');
      product.name = name;
    }

    if (updateProductDto.categoryId) {
      const category = await this.categoryRepository.findOne({
        where: { id: updateProductDto.categoryId, isActive: true },
      });
      if (!category) throw new BadRequestException('La categoría no existe o está inactiva');
      product.category = category;
    }

    if (updateProductDto.description !== undefined) product.description = updateProductDto.description?.trim();
    if (updateProductDto.price !== undefined) product.price = updateProductDto.price;
    if (updateProductDto.stock !== undefined) product.stock = updateProductDto.stock;
    if (updateProductDto.imageUrl !== undefined) product.imageUrl = updateProductDto.imageUrl;

    const saved = await this.productRepository.save(product);
    await this.auditService.log({
      eventType: 'UPDATE',
      resource: 'products',
      resourceId: id,
      method: 'PATCH',
      endpoint: '/products/:id',
      statusCode: 200,
      message: 'Producto actualizado',
    });
    return saved;
  }

  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    product.isActive = false;
    await this.productRepository.save(product);
    await this.auditService.log({
      eventType: 'DELETE',
      resource: 'products',
      resourceId: id,
      method: 'DELETE',
      endpoint: '/products/:id',
      statusCode: 204,
      message: 'Producto eliminado lógicamente',
    });
  }
}
