import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CreditNote } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { toNumber } from '../common/decimal.mapper.js';
import { renderCreditNoteDocument } from './credit-note-template.util.js';
import type { BusinessInfo } from './invoice-template.util.js';
import { signInvoiceToken, verifyInvoiceToken } from './invoice-token.util.js';

function toCreditNoteResponse(creditNote: CreditNote) {
  return {
    id: creditNote.id,
    orderId: creditNote.orderId,
    sequenceNo: creditNote.sequenceNo,
    reason: creditNote.reason,
    taxableAdjustment: toNumber(creditNote.taxableAdjustment),
    cgstAdjustment: toNumber(creditNote.cgstAdjustment),
    sgstAdjustment: toNumber(creditNote.sgstAdjustment),
    igstAdjustment: toNumber(creditNote.igstAdjustment),
    totalAdjustment: toNumber(creditNote.totalAdjustment),
    createdAt: creditNote.createdAt,
  };
}

export interface CreateCreditNoteInput {
  reason: string;
  taxableAdjustment?: number;
  cgstAdjustment?: number;
  sgstAdjustment?: number;
  igstAdjustment?: number;
}

@Injectable()
export class CreditNoteService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private businessInfo(): BusinessInfo {
    return {
      name: this.config.get<string>('BUSINESS_NAME', 'MintPlus'),
      gstin: this.config.get<string>('BUSINESS_GSTIN', ''),
      address: this.config.get<string>('BUSINESS_ADDRESS', ''),
    };
  }

  async create(orderId: string, input: CreateCreditNoteInput) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const taxableAdjustment = input.taxableAdjustment ?? 0;
    const cgstAdjustment = input.cgstAdjustment ?? 0;
    const sgstAdjustment = input.sgstAdjustment ?? 0;
    const igstAdjustment = input.igstAdjustment ?? 0;
    const totalAdjustment = taxableAdjustment + cgstAdjustment + sgstAdjustment + igstAdjustment;

    const creditNote = await this.prisma.creditNote.create({
      data: {
        orderId,
        reason: input.reason,
        taxableAdjustment,
        cgstAdjustment,
        sgstAdjustment,
        igstAdjustment,
        totalAdjustment,
      },
    });
    return toCreditNoteResponse(creditNote);
  }

  async listForOrder(orderId: string) {
    const creditNotes = await this.prisma.creditNote.findMany({ where: { orderId }, orderBy: { createdAt: 'desc' } });
    return creditNotes.map(toCreditNoteResponse);
  }

  private async loadCreditNote(id: string) {
    const creditNote = await this.prisma.creditNote.findUnique({
      where: { id },
      include: { order: { include: { customer: true, address: true } } },
    });
    if (!creditNote) {
      throw new NotFoundException('Credit note not found');
    }
    return creditNote;
  }

  async renderDocument(id: string): Promise<string> {
    const creditNote = await this.loadCreditNote(id);
    return renderCreditNoteDocument(creditNote, this.businessInfo());
  }

  mintLink(creditNoteId: string): string {
    const secret = this.config.getOrThrow<string>('INVOICE_TOKEN_SECRET');
    const token = signInvoiceToken(creditNoteId, secret);
    const base = this.config.get<string>('APP_BASE_URL', 'http://localhost:3000');
    return `${base}/api/credit-notes/${creditNoteId}?token=${token}`;
  }

  verifyToken(creditNoteId: string, token: string): boolean {
    const secret = this.config.getOrThrow<string>('INVOICE_TOKEN_SECRET');
    return verifyInvoiceToken(token, creditNoteId, secret);
  }
}
