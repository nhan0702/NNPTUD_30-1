const { useState, useEffect } = React;

function ProductTable() {
    const [products, setProducts] = useState([]);
    const [filteredProducts, setFilteredProducts] = useState([]);
    const [searchTitle, setSearchTitle] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [sortBy, setSortBy] = useState(null); // null, 'price_asc', 'price_desc', 'name_asc', 'name_desc'
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedImage, setSelectedImage] = useState(null);

    // Fetch dữ liệu từ API
    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const response = await fetch('https://api.escuelajs.co/api/v1/products');

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            // Xử lý dữ liệu từ API
            const processedData = data.map((product) => {
                // Xử lý images từ API
                let images = [];

                if (product.images && Array.isArray(product.images)) {
                    // Filter URLs hợp lệ
                    images = product.images.filter(img => {
                        if (!img) return false;
                        // Nếu img là object với url
                        if (typeof img === 'object' && img.url) {
                            return img.url.startsWith('http');
                        }
                        // Nếu img là string
                        if (typeof img === 'string') {
                            return img.startsWith('http') || img.startsWith('[');
                        }
                        return false;
                    }).map(img => {
                        // Extract URL từ object nếu cần
                        if (typeof img === 'object' && img.url) {
                            return img.url;
                        }
                        // Xử lý string URL được format
                        if (typeof img === 'string') {
                            try {
                                // Nếu là JSON string, parse nó
                                if (img.startsWith('[')) {
                                    const parsed = JSON.parse(img);
                                    if (Array.isArray(parsed)) {
                                        return parsed[0];
                                    }
                                }
                                return img;
                            } catch {
                                return img;
                            }
                        }
                        return img;
                    });
                }

                // Nếu không có ảnh, tạo placeholder từ title
                if (images.length === 0) {
                    images = [`https://via.placeholder.com/300x300?text=${encodeURIComponent(product.title)}`];
                }

                return {
                    id: product.id,
                    title: product.title || 'Sản phẩm không có tên',
                    slug: product.slug || product.title?.toLowerCase().replace(/\s+/g, '-') || '',
                    price: parseFloat(product.price) || 0,
                    description: product.description || 'Không có mô tả',
                    category: {
                        id: product.category?.id || 0,
                        name: product.category?.name || 'Không xác định',
                        slug: product.category?.slug || 'unknown',
                        image: product.category?.image || 'https://via.placeholder.com/150'
                    },
                    images: images,
                    creationAt: product.creationAt || new Date().toISOString(),
                    updatedAt: product.updatedAt || new Date().toISOString()
                };
            });

            setProducts(processedData);
            setFilteredProducts(processedData);
            setError(null);
            console.log(`Loaded ${processedData.length} products with images`, processedData.slice(0, 2));
        } catch (err) {
            setError(`Không thể tải dữ liệu sản phẩm: ${err.message}`);
            console.error('Error fetching products:', err);
        } finally {
            setLoading(false);
        }
    };

    // Xử lý tìm kiếm theo title
    useEffect(() => {
        let filtered = products.filter(product =>
            product.title.toLowerCase().includes(searchTitle.toLowerCase())
        );

        // Sắp xếp
        if (sortBy) {
            if (sortBy === 'price_asc') {
                filtered.sort((a, b) => a.price - b.price);
            } else if (sortBy === 'price_desc') {
                filtered.sort((a, b) => b.price - a.price);
            } else if (sortBy === 'name_asc') {
                filtered.sort((a, b) => a.title.localeCompare(b.title));
            } else if (sortBy === 'name_desc') {
                filtered.sort((a, b) => b.title.localeCompare(a.title));
            }
        }

        setFilteredProducts(filtered);
        setCurrentPage(1);
    }, [searchTitle, sortBy, products]);

    // Tính toán dữ liệu để hiển thị
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredProducts.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

    const handleSortClick = (type) => {
        if (sortBy === type) {
            // Bỏ sắp xếp nếu nhấn lại
            setSortBy(null);
        } else {
            setSortBy(type);
        }
    };

    const renderPaginationButtons = () => {
        const buttons = [];
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        if (startPage > 1) {
            buttons.push(
                <button key="first" onClick={() => setCurrentPage(1)}>
                    «
                </button>
            );
            buttons.push(<span key="start-dots">...</span>);
        }

        for (let i = startPage; i <= endPage; i++) {
            buttons.push(
                <button
                    key={i}
                    className={currentPage === i ? 'active' : ''}
                    onClick={() => setCurrentPage(i)}
                >
                    {i}
                </button>
            );
        }

        if (endPage < totalPages) {
            buttons.push(<span key="end-dots">...</span>);
            buttons.push(
                <button key="last" onClick={() => setCurrentPage(totalPages)}>
                    »
                </button>
            );
        }

        return buttons;
    };

    if (loading) {
        return <div className="no-data">Đang tải dữ liệu...</div>;
    }

    if (error) {
        return <div className="no-data" style={{ color: '#e74c3c' }}>{error}</div>;
    }

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold mb-6 text-gray-800">Quản lý Sản phẩm</h1>

                {/* Controls */}
                <div className="controls bg-white p-4 rounded-lg shadow">
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên sản phẩm..."
                        value={searchTitle}
                        onChange={(e) => setSearchTitle(e.target.value)}
                        className="search-input"
                    />

                    <div>
                        <strong style={{ marginRight: '10px' }}>Sắp xếp:</strong>
                        <button
                            className={`sort-btn ${sortBy === 'price_asc' ? 'active' : ''}`}
                            onClick={() => handleSortClick('price_asc')}
                        >
                            💰 Giá tăng
                        </button>
                        <button
                            className={`sort-btn ${sortBy === 'price_desc' ? 'active' : ''}`}
                            onClick={() => handleSortClick('price_desc')}
                        >
                            💰 Giá giảm
                        </button>
                        <button
                            className={`sort-btn ${sortBy === 'name_asc' ? 'active' : ''}`}
                            onClick={() => handleSortClick('name_asc')}
                        >
                            A→Z
                        </button>
                        <button
                            className={`sort-btn ${sortBy === 'name_desc' ? 'active' : ''}`}
                            onClick={() => handleSortClick('name_desc')}
                        >
                            Z→A
                        </button>
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white rounded-lg shadow mt-6 table-container">
                    <div className="table-wrapper">
                        {currentItems.length > 0 ? (
                            <table>
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Hình ảnh</th>
                                        <th>Tên sản phẩm</th>
                                        <th>Danh mục</th>
                                        <th>Giá</th>
                                        <th>Mô tả</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentItems.map((product) => (
                                        <tr key={product.id}>
                                            <td><strong>#{product.id}</strong></td>
                                            <td>
                                                <div className="images-container">
                                                    {product.images && product.images.length > 0 ? (
                                                        product.images.map((img, idx) => (
                                                            <img
                                                                key={idx}
                                                                src={img}
                                                                alt={`${product.title} ${idx + 1}`}
                                                                className="product-image"
                                                                onClick={() => setSelectedImage(img)}
                                                                title="Nhấn để xem chi tiết"
                                                                loading="lazy"
                                                                onError={(e) => {
                                                                    e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="80" height="80"%3E%3Crect fill="%23f0f0f0" width="80" height="80"/%3E%3Ctext x="50%25" y="50%25" font-size="10" fill="%23999" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E';
                                                                }}
                                                            />
                                                        ))
                                                    ) : (
                                                        <span style={{ color: '#7f8c8d' }}>Không có hình ảnh</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td>{product.title}</td>
                                            <td>
                                                <span className="category-badge">
                                                    {product.category.name}
                                                </span>
                                            </td>
                                            <td className="price-highlight">${product.price}</td>
                                            <td style={{ fontSize: '13px', color: '#555' }}>
                                                {product.description.substring(0, 50)}...
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div className="no-data">Không tìm thấy sản phẩm nào phù hợp</div>
                        )}
                    </div>
                </div>

                {/* Pagination Controls */}
                <div className="controls bg-white p-4 rounded-lg shadow mt-6">
                    <div>
                        <label>
                            <strong>Hiển thị mỗi trang:</strong>
                            <select
                                value={itemsPerPage}
                                onChange={(e) => {
                                    setItemsPerPage(parseInt(e.target.value));
                                    setCurrentPage(1);
                                }}
                                className="per-page-select"
                                style={{ marginLeft: '10px' }}
                            >
                                <option value={5}>5 mục</option>
                                <option value={10}>10 mục</option>
                                <option value={20}>20 mục</option>
                            </select>
                        </label>
                    </div>

                    <div style={{ textAlign: 'center', fontSize: '14px', color: '#555' }}>
                        Trang {currentPage} / {totalPages} (Tổng: {filteredProducts.length} sản phẩm)
                    </div>

                    {totalPages > 1 && (
                        <div className="pagination">
                            {renderPaginationButtons()}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal hiển thị hình ảnh chi tiết */}
            <div className={`modal ${selectedImage ? 'active' : ''}`} onClick={() => setSelectedImage(null)}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                    <span
                        className="modal-close"
                        onClick={() => setSelectedImage(null)}
                    >
                        ×
                    </span>
                    {selectedImage && (
                        <img src={selectedImage} alt="Chi tiết sản phẩm" className="modal-image" />
                    )}
                </div>
            </div>
        </div>
    );
}

ReactDOM.render(<ProductTable />, document.getElementById('root'));
