import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CatalogService } from './catalog.service.js';
import { ListProductsQuery } from './dto/list-products.query.js';

@ApiTags('catalog')
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('categories')
  listCategories() {
    return this.catalogService.listCategories();
  }

  @Get('products')
  listProducts(@Query() query: ListProductsQuery) {
    return this.catalogService.listProducts(query);
  }

  @Get('products/:id')
  getProduct(@Param('id') id: string) {
    return this.catalogService.getProduct(id);
  }

  @Get('vendors')
  listVendors() {
    return this.catalogService.listVendors();
  }

  @Get('vendors/:slug')
  getVendor(@Param('slug') slug: string) {
    return this.catalogService.getVendor(slug);
  }

  @Get('banners')
  listBanners() {
    return this.catalogService.listBanners();
  }
}
