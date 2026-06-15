import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity';

type AuditEvent = 'ACCESS' | 'CREATE' | 'UPDATE' | 'DELETE' | 'ERROR';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepository: Repository<AuditLog>,
  ) {}

  async log(data: {
    eventType: AuditEvent;
    resource: string;
    resourceId?: string | null;
    method?: string;
    endpoint?: string;
    statusCode?: number;
    message?: string;
  }): Promise<void> {
    try {
      await this.auditRepository.save(this.auditRepository.create(data));
    } catch {
      this.logger.warn('No se pudo registrar el evento de auditoría');
    }
  }

  async findAll() {
    return this.auditRepository.find({
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findOne(id: string) {
    const audit = await this.auditRepository.findOne({
      where: { id },
    });

    if (!audit) {
      throw new NotFoundException('Registro de auditoría no encontrado');
    }

    return audit;
  }
}