import logging
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.db import transaction
from django.db.models import Sum, F, Q, Count, ExpressionWrapper, DecimalField
from django.utils import timezone
from datetime import timedelta
from .models import Product, ProductVariant, ProductVariantImage, StockMovement
from .serializers import (
    ProductSerializer,
    ProductVariantSerializer,
    ProductVariantImageSerializer,
    StockMovementSerializer,
)

logger = logging.getLogger(__name__)


# SKU CODE GENERATION
def _generate_sku(product, size, colour):
    return f"{product.product_code}-{size.upper()}-{colour.upper().replace(' ', '')}"


class ProductListCreateView(APIView):

    def get(self, request):
        try:
            qs = Product.objects.all()

            category  = request.query_params.get("category")
            search    = request.query_params.get("search")
            is_active = request.query_params.get("is_active")

            if category:
                qs = qs.filter(category__iexact=category)
            if search:
                qs = qs.filter(
                    Q(name__icontains=search) | Q(product_code__icontains=search)
                )
            if is_active is not None:
                qs = qs.filter(is_active=(is_active.lower() == "true"))

            qs = qs.order_by("-created_at")
            serializer = ProductSerializer(qs, many=True)
            logger.info("ProductListCreateView.get: returned %d products", qs.count())
            return Response(serializer.data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception(
                "ProductListCreateView.get: unexpected error | %s", str(e)
            )
            return Response(
                {"detail": "Something went wrong."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def post(self, request):
        try:
            serializer = ProductSerializer(data=request.data)
            if serializer.is_valid():
                code = serializer.validated_data.get("product_code", "")
                if Product.objects.filter(product_code__iexact=code).exists():
                    return Response(
                        {"product_code": "A product with this code already exists."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                product = serializer.save()
                return Response(
                    ProductSerializer(product).data, status=status.HTTP_201_CREATED
                )
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            logger.exception(
                "ProductListCreateView.post: unexpected error | %s", str(e)
            )
            return Response(
                {"detail": "Something went wrong."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class ProductDetailView(APIView):

    def _get_product(self, pk):
        try:
            return Product.objects.get(pk=pk)
        except Product.DoesNotExist:
            return None

    def get(self, request, pk):
        try:
            product = self._get_product(pk)
            if not product:
                return Response(
                    {"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND
                )

            data = ProductSerializer(product).data
            variants = product.variants.filter(is_active=True)
            data["variants"]          = ProductVariantSerializer(variants, many=True).data
            data["total_variants"]    = variants.count()
            data["total_stock_units"] = (variants.aggregate(t=Sum("current_stock"))["t"] or 0)
            return Response(data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception(
                "ProductDetailView.get: unexpected error for id=%s | %s", pk, str(e)
            )
            return Response(
                {"detail": "Something went wrong."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def put(self, request, pk):
        try:
            product = self._get_product(pk)
            if not product:
                return Response(
                    {"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND
                )

            serializer = ProductSerializer(product, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_200_OK)

            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            logger.exception(
                "ProductDetailView.put: unexpected error for id=%s | %s", pk, str(e)
            )
            return Response(
                {"detail": "Something went wrong."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def delete(self, request, pk):
        try:
            product = self._get_product(pk)
            if not product:
                return Response(
                    {"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND
                )

            product.is_active = False
            product.save(update_fields=["is_active", "updated_at"])
            product.variants.update(is_active=False)
            return Response({"detail": "Product deactivated."}, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception(
                "ProductDetailView.delete: unexpected error for id=%s | %s", pk, str(e)
            )
            return Response(
                {"detail": "An unexpected error occurred while deleting the product."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class ProductVariantListCreateView(APIView):

    def get(self, request):
        try:
            qs = ProductVariant.objects.select_related("product").all()

            product_id = request.query_params.get("product_id")
            size       = request.query_params.get("size")
            colour     = request.query_params.get("colour")
            low_stock  = request.query_params.get("low_stock")
            is_active  = request.query_params.get("is_active")

            if product_id:
                qs = qs.filter(product_id=product_id)
            if size:
                qs = qs.filter(size__iexact=size)
            if colour:
                qs = qs.filter(colour__icontains=colour)
            if low_stock and low_stock.lower() == "true":
                qs = qs.filter(current_stock__lte=F("low_stock_threshold"))
            if is_active is not None:
                qs = qs.filter(is_active=(is_active.lower() == "true"))

            qs = qs.order_by("product__name", "size", "colour")
            serializer = ProductVariantSerializer(qs, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception(
                "ProductVariantListCreateView.get: unexpected error | %s", str(e)
            )
            return Response(
                {"detail": "An unexpected error occurred while fetching variants."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def post(self, request):
        try:
            data = request.data.copy()

            if not data.get("sku"):
                try:
                    product = Product.objects.get(pk=data.get("product"))
                except Product.DoesNotExist:
                    return Response({"product": "Product not found."},status=status.HTTP_400_BAD_REQUEST)
                size   = data.get("size", "")
                colour = data.get("colour", "")
                if not size or not colour:
                    return Response({"detail": "size and colour are required to auto-generate SKU."},status=status.HTTP_400_BAD_REQUEST)
                data["sku"] = _generate_sku(product, size, colour)

            if ProductVariant.objects.filter(sku=data["sku"]).exists():
                return Response(
                    {"sku": f"SKU '{data['sku']}' already exists."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            serializer = ProductVariantSerializer(data=data)
            if serializer.is_valid():
                variant = serializer.save()
                return Response(
                    ProductVariantSerializer(variant).data, status=status.HTTP_201_CREATED
                )
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            logger.exception(
                "ProductVariantListCreateView.post: unexpected error | %s", str(e)
            )
            return Response({"detail": "Something went wrong"},status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ProductVariantDetailView(APIView):

    def _get_variant(self, pk):
        try:
            return ProductVariant.objects.select_related("product").get(pk=pk)
        except ProductVariant.DoesNotExist:
            return None

    def get(self, request, pk):
        try:
            variant = self._get_variant(pk)
            if not variant:
                return Response({"detail": "Variant not found."}, status=status.HTTP_404_NOT_FOUND)

            data = ProductVariantSerializer(variant).data
            data["is_low_stock"] = variant.current_stock <= variant.low_stock_threshold
            movements = variant.stock_movements.order_by("-created_at")[:10]
            data["recent_movements"] = StockMovementSerializer(movements, many=True).data
            return Response(data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception(
                "ProductVariantDetailView.get: unexpected error for id=%s | %s", pk, str(e)
            )
            return Response({"detail": "Something went wrong."},status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def put(self, request, pk):
        try:
            variant = self._get_variant(pk)
            if not variant:
                return Response({"detail": "Variant not found."}, status=status.HTTP_404_NOT_FOUND)

            serializer = ProductVariantSerializer(variant, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_200_OK)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            logger.exception(
                "ProductVariantDetailView.put: unexpected error for id=%s | %s", pk, str(e)
            )
            return Response({"detail": "Something went wrong."},status=status.HTTP_500_INTERNAL_SERVER_ERROR,)

    def delete(self, request, pk):
        try:
            variant = self._get_variant(pk)
            if not variant:
                return Response({"detail": "Variant not found."}, status=status.HTTP_404_NOT_FOUND )

            variant.is_active = False
            variant.save(update_fields=["is_active", "updated_at"])
            return Response({"detail": "Variant deactivated."}, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception(
                "ProductVariantDetailView.delete: unexpected error for id=%s | %s", pk, str(e))
            return Response(
                {"detail": "Something went wrong."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class StockReceiveView(APIView):

    @transaction.atomic
    def post(self, request):
        try:
            variant_id = request.data.get("variant")
            quantity   = request.data.get("quantity")

            if not variant_id or not quantity:
                return Response(
                    {"detail": "variant and quantity are required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                quantity = int(quantity)
                if quantity <= 0:
                    raise ValueError("quantity must be positive")
            except (ValueError, TypeError) as ve:
                logger.warning("StockReceiveView.post: invalid quantity | %s", str(ve))
                return Response(
                    {"quantity": "Must be a positive integer."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                variant = ProductVariant.objects.select_for_update().get(pk=variant_id)
            except ProductVariant.DoesNotExist:
                return Response(
                    {"variant": "Variant not found."}, status=status.HTTP_404_NOT_FOUND
                )

            if not variant.is_active:
                return Response(
                    {"detail": "Cannot receive stock for an inactive variant."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            movement = StockMovement.objects.create(
                variant=variant,
                movement_type=StockMovement.IN,
                quantity=quantity,
                reference=request.data.get("reference", ""),
                remarks=request.data.get("remarks", ""),
                created_by=request.user if request.user.is_authenticated else None,
            )

            variant.current_stock += quantity
            variant.save(update_fields=["current_stock", "updated_at"])

            return Response(
                {
                    "detail": "Stock received successfully.",
                    "movement": StockMovementSerializer(movement).data,
                    "current_stock": variant.current_stock,
                },
                status=status.HTTP_201_CREATED,
            )

        except Exception as e:
            logger.exception("StockReceiveView.post: unexpected error | %s", str(e))
            return Response(
                {"detail": "Something went wrong."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class StockIssueView(APIView):

    @transaction.atomic
    def post(self, request):
        try:
            variant_id = request.data.get("variant")
            quantity   = request.data.get("quantity")

            if not variant_id or not quantity:
                return Response({"detail": "variant and quantity are required."},status=status.HTTP_400_BAD_REQUEST)

            try:
                quantity = int(quantity)
                if quantity <= 0:
                    raise ValueError("quantity must be positive")
            except (ValueError, TypeError) as ve:
                return Response({"quantity": "Must be a positive integer."},status=status.HTTP_400_BAD_REQUEST)

            try:
                variant = ProductVariant.objects.select_for_update().get(pk=variant_id)
            except ProductVariant.DoesNotExist:
                return Response({"variant": "Variant not found."}, status=status.HTTP_404_NOT_FOUND)

            if not variant.is_active:
                return Response({"detail": "Cannot issue stock for an inactive variant."},status=status.HTTP_400_BAD_REQUEST)

            if quantity > variant.current_stock:
                return Response(
                    {
                        "detail": "Insufficient stock.",
                        "available": variant.current_stock,
                        "requested": quantity,
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            movement = StockMovement.objects.create(
                variant=variant,
                movement_type=StockMovement.OUT,
                quantity=quantity,
                reference=request.data.get("reference", ""),
                remarks=request.data.get("remarks", ""),
                created_by=request.user if request.user.is_authenticated else None,
            )

            variant.current_stock -= quantity
            variant.save(update_fields=["current_stock", "updated_at"])

            return Response(
                {
                    "detail": "Stock issued successfully.",
                    "movement": StockMovementSerializer(movement).data,
                    "current_stock": variant.current_stock,
                },
                status=status.HTTP_201_CREATED,
            )

        except Exception as e:
            logger.exception("StockIssueView.post: unexpected error | %s", str(e))
            return Response(
                {"detail": "Something went wrong."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class StockMovementListView(APIView):

    def get(self, request):
        try:
            qs = StockMovement.objects.select_related(
                "variant__product", "created_by"
            ).all()

            variant_id    = request.query_params.get("variant_id")
            movement_type = request.query_params.get("movement_type")
            from_date     = request.query_params.get("from_date")
            to_date       = request.query_params.get("to_date")

            if variant_id:
                qs = qs.filter(variant_id=variant_id)
            if movement_type:
                qs = qs.filter(movement_type=movement_type.upper())
            if from_date:
                qs = qs.filter(created_at__date__gte=from_date)
            if to_date:
                qs = qs.filter(created_at__date__lte=to_date)

            qs = qs.order_by("-created_at")
            serializer = StockMovementSerializer(qs, many=True)
            
            return Response(serializer.data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception(
                "StockMovementListView.get: unexpected error | %s", str(e)
            )
            return Response(
                {"detail": "Something went wrong."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )



class AvailableStockView(APIView):
    def get(self, request):
        try:
            qs = ProductVariant.objects.select_related("product").filter(is_active=True)

            product_id = request.query_params.get("product_id")
            category   = request.query_params.get("category")

            if product_id:
                qs = qs.filter(product_id=product_id)
            if category:
                qs = qs.filter(product__category__iexact=category)

            qs = qs.order_by("product__name", "size", "colour")

            result = [
                {
                    "variant_id":    v.id,
                    "sku":           v.sku,
                    "product_name":  v.product.name,
                    "product_code":  v.product.product_code,
                    "category":      v.product.category,
                    "size":          v.size,
                    "colour":        v.colour,
                    "current_stock": v.current_stock,
                    "is_low_stock":  v.current_stock <= v.low_stock_threshold,
                }
                for v in qs
            ]
            return Response(result, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception(
                "AvailableStockView.get: unexpected error | %s", str(e)
            )
            return Response(
                {"detail": "Something went wrong."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )



class LowStockAlertView(APIView):

    def get(self, request):
        try:
            qs = (
                ProductVariant.objects
                .select_related("product")
                .filter(is_active=True, current_stock__lte=F("low_stock_threshold"))
                .order_by("current_stock")
            )

            result = [
                {
                    "variant_id":          v.id,
                    "sku":                 v.sku,
                    "product_name":        v.product.name,
                    "product_code":        v.product.product_code,
                    "size":                v.size,
                    "colour":              v.colour,
                    "current_stock":       v.current_stock,
                    "low_stock_threshold": v.low_stock_threshold,
                    "shortage":            v.low_stock_threshold - v.current_stock,
                    "out_of_stock":        v.current_stock == 0,
                }
                for v in qs
            ]
            return Response({"count": len(result), "alerts": result}, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception(
                "LowStockAlertView.get: unexpected error | %s", str(e)
            )
            return Response(
                {"detail": "Something went wrong."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )



class DashboardView(APIView):
    
    def get(self, request):
        try:
            today      = timezone.now().date()
            week_start = today - timedelta(days=7)

            total_products     = Product.objects.filter(is_active=True).count()
            total_variants     = ProductVariant.objects.filter(is_active=True).count()
            low_stock_count    = ProductVariant.objects.filter(
                is_active=True, current_stock__lte=F("low_stock_threshold")
            ).count()
            out_of_stock_count = ProductVariant.objects.filter(
                is_active=True, current_stock=0
            ).count()

            stock_value_qs = ProductVariant.objects.filter(is_active=True).annotate(
                line_value=ExpressionWrapper(
                    F("current_stock") * F("product__selling_price"),
                    output_field=DecimalField(max_digits=15, decimal_places=2),
                )
            ).aggregate(total=Sum("line_value"))
            total_stock_value = stock_value_qs["total"] or 0

            recent_in = (
                StockMovement.objects
                .filter(movement_type=StockMovement.IN, created_at__date__gte=week_start)
                .aggregate(total=Sum("quantity"))["total"] or 0
            )
            recent_out = (
                StockMovement.objects
                .filter(movement_type=StockMovement.OUT, created_at__date__gte=week_start)
                .aggregate(total=Sum("quantity"))["total"] or 0
            )

            categories = list(
                Product.objects.filter(is_active=True)
                .values("category")
                .annotate(count=Count("id"))
                .order_by("category")
            )

            low_stock_items = (
                ProductVariant.objects
                .select_related("product")
                .filter(is_active=True, current_stock__lte=F("low_stock_threshold"))
                .order_by("current_stock")[:5]
            )
            low_stock_preview = [
                {
                    "sku":           v.sku,
                    "product_name":  v.product.name,
                    "size":          v.size,
                    "colour":        v.colour,
                    "current_stock": v.current_stock,
                    "threshold":     v.low_stock_threshold,
                }
                for v in low_stock_items
            ]

            recent_movements = (
                StockMovement.objects
                .select_related("variant__product", "created_by")
                .order_by("-created_at")[:5]
            )
            recent_movement_data = StockMovementSerializer(recent_movements, many=True).data

            return Response({
                "summary": {
                    "total_products":     total_products,
                    "total_variants":     total_variants,
                    "low_stock_count":    low_stock_count,
                    "out_of_stock_count": out_of_stock_count,
                    "total_stock_value":  total_stock_value,
                },
                "last_7_days": {
                    "stock_received": recent_in,
                    "stock_issued":   recent_out,
                },
                "categories":        categories,
                "low_stock_preview": low_stock_preview,
                "recent_movements":  recent_movement_data,
            }, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception("DashboardView.get: unexpected error | %s", str(e))
            return Response(
                {"detail": "Something went wrong."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
