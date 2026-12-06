
from django.db import models
from django.contrib.auth.models import User
from simple_history.models import HistoricalRecords

class Product(models.Model):

    name = models.CharField(max_length=150)
    product_code = models.CharField( max_length=50,unique=True)
    description = models.TextField( blank=True,null=True)
    category = models.CharField(max_length=100)
    selling_price = models.DecimalField(max_digits=10,decimal_places=2)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    def __str__(self):
        return self.name



class ProductVariant(models.Model):

    product = models.ForeignKey(Product,on_delete=models.PROTECT,related_name="variants")
    sku = models.CharField(max_length=80,unique=True)
    size = models.CharField(max_length=20)
    colour = models.CharField(max_length=50)
    current_stock = models.PositiveIntegerField(default=0)
    low_stock_threshold = models.PositiveIntegerField(default=5)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["product", "size", "colour"],
                name="unique_product_size_colour"
            )
        ]

    def __str__(self):
        return self.sku

class ProductVariantImage(models.Model):

    variant = models.ForeignKey(ProductVariant,on_delete=models.CASCADE,related_name="images")
    image = models.ImageField(upload_to="product_variants/%Y/%m/")
    is_primary = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return f"{self.variant.sku} - Image {self.id}"

    class Meta:
        ordering = ["-is_primary", "-created_at"]


class StockMovement(models.Model):

    IN = "IN"
    OUT = "OUT"

    MOVEMENT_CHOICES = [
        (IN, "Stock Received"),
        (OUT, "Stock Issued"),
    ]

    variant = models.ForeignKey(ProductVariant,on_delete=models.PROTECT,related_name="stock_movements")
    movement_type = models.CharField(max_length=3,choices=MOVEMENT_CHOICES)
    quantity = models.PositiveIntegerField()
    reference = models.CharField(max_length=100,blank=True)
    remarks = models.TextField(blank=True)
    created_by = models.ForeignKey(User,on_delete=models.SET_NULL,null=True,blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    history = HistoricalRecords()

    def __str__(self):
        return (
            f"{self.variant.sku} - "
            f"{self.movement_type} - {self.quantity}"
        )
