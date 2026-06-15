import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './entities/category.entity';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    private readonly auditService: AuditService,
  ) {}

  async create(createCategoryDto: CreateCategoryDto): Promise<Category> {
    const name = createCategoryDto.name.trim().toLowerCase();
    const exists = await this.categoryRepository.findOneBy({ name });
    if (exists) throw new ConflictException('La categoría ya existe');

    const category = this.categoryRepository.create({
      name,
      description: createCategoryDto.description?.trim(),
    });
    const saved = await this.categoryRepository.save(category);
    await this.auditService.log({ eventType: 'CREATE', resource: 'categories', resourceId: saved.id, method: 'POST', endpoint: '/categories', statusCode: 201, message: 'Categoría creada' });
    return saved;
  }

  async findAll(): Promise<Category[]> {
    const categories = await this.categoryRepository.find({ where: { isActive: true }, order: { name: 'ASC' } });
    await this.auditService.log({ eventType: 'ACCESS', resource: 'categories', method: 'GET', endpoint: '/categories', statusCode: 200, message: 'Listado de categorías consultado' });
    return categories;
  }

  async findOne(id: string): Promise<Category> {
    const category = await this.categoryRepository.findOne({ where: { id, isActive: true } });
    if (!category) throw new NotFoundException('Categoría no encontrada');
    await this.auditService.log({ eventType: 'ACCESS', resource: 'categories', resourceId: id, method: 'GET', endpoint: '/categories/:id', statusCode: 200, message: 'Categoría consultada' });
    return category;
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);

    if (updateCategoryDto.name) {
      const name = updateCategoryDto.name.trim().toLowerCase();
      const duplicate = await this.categoryRepository.findOneBy({ name });
      if (duplicate && duplicate.id !== id) throw new ConflictException('La categoría ya existe');
      category.name = name;
    }
    if (updateCategoryDto.description !== undefined) category.description = updateCategoryDto.description?.trim();

    const saved = await this.categoryRepository.save(category);
    await this.auditService.log({ eventType: 'UPDATE', resource: 'categories', resourceId: id, method: 'PUT', endpoint: '/categories/:id', statusCode: 200, message: 'Categoría actualizada' });
    return saved;
  }

  async remove(id: string): Promise<void> {
    const category = await this.findOne(id);
    category.isActive = false;
    await this.categoryRepository.save(category);
    await this.auditService.log({ eventType: 'DELETE', resource: 'categories', resourceId: id, method: 'DELETE', endpoint: '/categories/:id', statusCode: 204, message: 'Categoría eliminada lógicamente' });
  }
}
