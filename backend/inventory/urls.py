from django.urls import path
from .views import (
    ProductListCreateView,
    ProductDetailView,
    ProductVariantListCreateView,
    ProductVariantDetailView,
    StockReceiveView,
    StockIssueView,
    StockMovementListView,
    AvailableStockView,
    LowStockAlertView,
    DashboardView,
)

urlpatterns = [
    path("products/",          ProductListCreateView.as_view(),  name="product-list-create"),
    path("products/<int:pk>/", ProductDetailView.as_view(),      name="product-detail"),

    path("variants/",          ProductVariantListCreateView.as_view(), name="variant-list-create"),
    path("variants/<int:pk>/", ProductVariantDetailView.as_view(),     name="variant-detail"),
    path("stock/receive/",     StockReceiveView.as_view(),       name="stock-receive"),
    path("stock/issue/",       StockIssueView.as_view(),         name="stock-issue"),
    path("stock/movements/",   StockMovementListView.as_view(),  name="stock-movements"),
    path("stock/available/",   AvailableStockView.as_view(),     name="stock-available"),
    path("stock/low-stock/",   LowStockAlertView.as_view(),      name="low-stock-alerts"),

    path("dashboard/",         DashboardView.as_view(),          name="dashboard"),
]
