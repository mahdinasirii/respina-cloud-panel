from django.urls import path

from cloud import views

urlpatterns = [
    path("api/ready/", views.ready),
    path("api/session/", views.session),
    path("api/summary/", views.summary),
    path("api/customers/", views.CustomerList.as_view()),
    path("api/customers/<int:pk>/", views.CustomerDetail.as_view()),
    path("api/customers/<int:customer_id>/services/", views.CustomerServices.as_view()),
    path("api/customers/<int:customer_id>/services/<int:service_id>/status/", views.update_status),
    path("api/customers/<int:customer_id>/services/<int:service_id>/history/", views.ServiceStatusHistory.as_view()),
]
