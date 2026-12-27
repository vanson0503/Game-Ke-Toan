# Nguồn gốc và tài liệu nghiên cứu

## Asset của bản demo

- Hình học nhân vật, tóc, trang phục, đồ dùng, bố cục và chuyển động được viết riêng trong `asset-lab/src`. Không nhập lại sprite Meru, Cozy, Kenney, clip Mixamo hay model mua/tải từ cửa hàng asset.
- Texture chữ, biển hiệu và bóng chân được tạo bằng Canvas trong mã nguồn. Không có font hoặc texture tải từ máy chủ bên ngoài khi chạy demo.
- `concept-v1.png` được tạo bằng công cụ imagegen tích hợp để định hướng hình ảnh. Concept được lưu riêng; không được dùng làm bằng chứng rằng mô hình 3D có đúng toàn bộ chi tiết trong tranh.
- Thư viện kỹ thuật Three.js được cài qua npm, phiên bản cụ thể trong `package-lock.json`. Giấy phép MIT được giữ nguyên tại `licenses/THREE-MIT.txt`. Thư viện là công cụ dựng và xuất, không phải nguồn nhân vật hay đồ vật.

## Tài liệu đã tham khảo

- [Three.js OrthographicCamera](https://threejs.org/docs/pages/OrthographicCamera.html) để chọn camera giữ tỷ lệ giữa nhân vật, đồ vật và sàn.
- [Three.js GLTFExporter](https://threejs.org/docs/pages/GLTFExporter.html) để xuất mô hình và clip hoạt ảnh vào GLB.
- [Three.js SkeletonUtils](https://threejs.org/docs/pages/module-SkeletonUtils) để đánh giá lựa chọn clone nhân vật có skeleton. Nhân vật v2 dùng skeleton và SkinnedMesh. Mỗi nhân vật được tạo từ nguồn riêng thay vì clone skeleton, nên không phụ thuộc SkeletonUtils khi chạy.

## Những điều cần phân biệt

“Nguyên bản” ở đây mô tả nguồn tạo bộ mô hình, bố cục và chuyển động của dự án, không phải cam kết pháp lý về tính độc quyền tuyệt đối của hình ảnh do AI tạo. Giấy phép thư viện bên thứ ba vẫn đi kèm khi phân phối công cụ.

