"""Product and inventory endpoint tests."""

from __future__ import annotations

import io


def _create(client, headers, **overrides):
    payload = {
        "name": "Woven market basket",
        "description": "A sturdy handwoven basket.",
        "price": "7500",
        "stock": "8",
        "category": "Bags",
    }
    payload.update(overrides)
    response = client.post("/api/products", data=payload, headers=headers)
    assert response.status_code == 201, response.get_json()
    return response.get_json()["product"]


def test_create_product(client, register, product_payload):
    auth = register()
    response = client.post(
        "/api/products", data=product_payload, headers=auth["headers"]
    )

    assert response.status_code == 201
    product = response.get_json()["product"]
    assert product["name"] == "Woven market basket"
    assert product["price"] == 7500.0
    assert product["stock"] == 8
    assert product["stock_status"] == "in_stock"
    assert product["is_available"] is True


def test_create_product_validation(client, register):
    auth = register()
    response = client.post(
        "/api/products",
        data={"name": "A", "price": "-2", "stock": "2.5", "category": ""},
        headers=auth["headers"],
    )

    assert response.status_code == 422
    details = response.get_json()["error"]["details"]
    assert set(details) == {"name", "price", "stock"}


def test_product_defaults_category(client, register):
    auth = register()
    product = _create(client, auth["headers"], category="")
    assert product["category"] == "Autre"


def test_upload_image_and_serve_it(client, register, png_file):
    auth = register()
    response = client.post(
        "/api/products",
        data={
            "name": "Hand-painted bowl",
            "price": "4500",
            "stock": "4",
            "category": "Home",
            "image": (png_file, "bowl.png"),
        },
        headers=auth["headers"],
        content_type="multipart/form-data",
    )

    assert response.status_code == 201
    product = response.get_json()["product"]
    assert product["image_url"].startswith("/uploads/products/")
    image_response = client.get(product["image_url"])
    assert image_response.status_code == 200
    assert image_response.mimetype == "image/webp"


def test_reject_invalid_image_content(client, register):
    auth = register()
    response = client.post(
        "/api/products",
        data={
            "name": "Broken image product",
            "price": "4500",
            "stock": "4",
            "image": (io.BytesIO(b"not really an image"), "fake.png"),
        },
        headers=auth["headers"],
        content_type="multipart/form-data",
    )

    assert response.status_code == 422
    assert "image valide" in response.get_json()["error"]["details"]["image"]


def test_reject_unsupported_image_extension(client, register):
    auth = register()
    response = client.post(
        "/api/products",
        data={
            "name": "Vector product",
            "price": "4500",
            "stock": "4",
            "image": (io.BytesIO(b"<svg></svg>"), "picture.svg"),
        },
        headers=auth["headers"],
        content_type="multipart/form-data",
    )

    assert response.status_code == 422
    assert "JPG" in response.get_json()["error"]["details"]["image"]


def test_list_search_filter_and_pagination(client, register):
    auth = register()
    _create(client, auth["headers"], name="Ankara fabric", category="Fabrics", stock="9")
    _create(
        client,
        auth["headers"],
        name="Leather sandals",
        category="Footwear",
        stock="2",
    )
    _create(
        client,
        auth["headers"],
        name="Sold-out scarf",
        category="Fabrics",
        stock="0",
    )

    response = client.get("/api/products?q=leather", headers=auth["headers"])
    assert response.status_code == 200
    assert [item["name"] for item in response.get_json()["items"]] == [
        "Leather sandals"
    ]

    response = client.get(
        "/api/products?category=Fabrics&stock=out_of_stock",
        headers=auth["headers"],
    )
    assert [item["name"] for item in response.get_json()["items"]] == [
        "Sold-out scarf"
    ]

    response = client.get(
        "/api/products?stock=low_stock&sort=name_asc", headers=auth["headers"]
    )
    assert [item["name"] for item in response.get_json()["items"]] == [
        "Leather sandals"
    ]

    response = client.get("/api/products?per_page=2&page=2", headers=auth["headers"])
    payload = response.get_json()
    assert len(payload["items"]) == 1
    assert payload["pagination"] == {
        "page": 2,
        "per_page": 2,
        "total": 3,
        "pages": 2,
        "has_next": False,
        "has_prev": True,
    }


def test_categories_are_owner_scoped(client, register):
    first = register(email="first@example.com")
    second = register(email="second@example.com", shop_name="Second Shop")
    _create(client, first["headers"], category="Bags")
    _create(client, first["headers"], category="Bags")
    _create(client, second["headers"], category="Beauty")

    response = client.get("/api/products/categories", headers=first["headers"])
    assert response.get_json()["categories"] == [{"name": "Bags", "count": 2}]


def test_update_product(client, register):
    auth = register()
    product = _create(client, auth["headers"])

    response = client.patch(
        f"/api/products/{product['id']}",
        data={
            "name": "Updated basket",
            "price": "8000",
            "stock": "2",
            "description": "New description",
            "category": "Home",
        },
        headers=auth["headers"],
    )

    assert response.status_code == 200
    updated = response.get_json()["product"]
    assert updated["name"] == "Updated basket"
    assert updated["price"] == 8000.0
    assert updated["stock_status"] == "low_stock"


def test_adjust_stock_by_delta_and_reject_below_zero(client, register):
    auth = register()
    product = _create(client, auth["headers"], stock="2")

    response = client.patch(
        f"/api/products/{product['id']}/stock",
        json={"delta": -1},
        headers=auth["headers"],
    )
    assert response.status_code == 200
    assert response.get_json()["product"]["stock"] == 1

    response = client.patch(
        f"/api/products/{product['id']}/stock",
        json={"delta": -5},
        headers=auth["headers"],
    )
    assert response.status_code == 422
    assert "en dessous de zéro" in response.get_json()["error"]["details"]["delta"]


def test_set_stock_directly_and_availability(client, register):
    auth = register()
    product = _create(client, auth["headers"], stock="0")

    response = client.patch(
        f"/api/products/{product['id']}/stock",
        json={"stock": 7},
        headers=auth["headers"],
    )
    assert response.get_json()["product"]["stock_status"] == "in_stock"

    response = client.patch(
        f"/api/products/{product['id']}/availability",
        json={"is_available": False},
        headers=auth["headers"],
    )
    assert response.get_json()["product"]["is_available"] is False
    assert response.get_json()["product"]["stock_status"] == "out_of_stock"


def test_delete_product_and_image(client, register, png_file):
    auth = register()
    response = client.post(
        "/api/products",
        data={
            "name": "Photo product",
            "price": "9000",
            "stock": "1",
            "image": (png_file, "photo.png"),
        },
        headers=auth["headers"],
        content_type="multipart/form-data",
    )
    product = response.get_json()["product"]
    image_path = product["image_url"]

    response = client.delete(
        f"/api/products/{product['id']}", headers=auth["headers"]
    )
    assert response.status_code == 204
    assert client.get(f"/api/products/{product['id']}", headers=auth["headers"]).status_code == 404
    assert client.get(image_path).status_code == 404


def test_products_are_isolated_between_owners(client, register):
    owner = register(email="owner@example.com")
    stranger = register(email="stranger@example.com", shop_name="Stranger Shop")
    product = _create(client, owner["headers"])

    assert (
        client.get(
            f"/api/products/{product['id']}", headers=stranger["headers"]
        ).status_code
        == 404
    )
    assert (
        client.patch(
            f"/api/products/{product['id']}",
            json={"stock": 1},
            headers=stranger["headers"],
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/api/products/{product['id']}", headers=stranger["headers"]
        ).status_code
        == 404
    )


def test_dashboard_summary(client, register):
    auth = register()
    _create(client, auth["headers"], name="Healthy", price="1000", stock="9")
    _create(client, auth["headers"], name="Low", price="2000", stock="2")
    _create(client, auth["headers"], name="Sold out", price="3000", stock="0")

    response = client.get("/api/dashboard", headers=auth["headers"])
    assert response.status_code == 200
    payload = response.get_json()

    assert payload["stats"]["total_products"] == 3
    assert payload["stats"]["in_stock"] == 1
    assert payload["stats"]["low_stock"] == 1
    assert payload["stats"]["out_of_stock"] == 1
    assert payload["stats"]["total_units"] == 11
    assert payload["stats"]["inventory_value"] == 13000.0
    assert len(payload["recent_products"]) == 3
    assert {item["name"] for item in payload["attention_products"]} == {
        "Low",
        "Sold out",
    }
