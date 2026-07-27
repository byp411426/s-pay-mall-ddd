import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Button, Card, Empty, Input, Pagination, Skeleton, Typography, message } from 'antd';
import { LogoutOutlined, SearchOutlined, UnorderedListOutlined, UserOutlined } from '@ant-design/icons';
import { queryMallProducts, searchGoods } from '@/api';
import { MallProductView } from '@/types';
import { handleApiError } from '@/utils';
import { useAuth } from '@/hooks';
import styles from './index.module.less';

const { Title, Text } = Typography;

const MallPage: React.FC = () => {
  const navigate = useNavigate();
  const { userId, displayName, logout, checkAuth } = useAuth();
  const [products, setProducts] = useState<MallProductView[]>([]);
  const [displayProducts, setDisplayProducts] = useState<MallProductView[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [notifications, setNotifications] = useState<Array<{ id: number; user: string; product: string }>>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  useEffect(() => {
    if (!checkAuth() || !userId) {
      return;
    }
    void loadProducts(userId);
  }, [checkAuth, userId]);

  useEffect(() => {
    const timer = setInterval(() => {
      const users = ['张*', '李*', '王*', '刘*', '陈*', '杨*', '赵*', '黄*', '周*', '吴*'];
      const productNames = ['MyBatis', 'Spring', 'Redis', 'RabbitMQ', 'DDD Pay', 'Kafka'];
      const randomUser = users[Math.floor(Math.random() * users.length)];
      const randomProduct = productNames[Math.floor(Math.random() * productNames.length)];

      const newNotification = {
        id: Date.now(),
        user: randomUser,
        product: randomProduct,
      };

      setNotifications((prev) => [...prev, newNotification]);

      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== newNotification.id));
      }, 5000);
    }, 8000);

    return () => clearInterval(timer);
  }, []);

  const loadProducts = async (currentUserId: string) => {
    try {
      setLoading(true);
      const result = await queryMallProducts(currentUserId);
      setProducts(result);
      setDisplayProducts(result);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (value?: string) => {
    const query = (value ?? keyword).trim();
    setCurrentPage(1);
    if (!query) {
      setDisplayProducts(products);
      return;
    }

    setSearching(true);
    try {
      const esResults = await searchGoods(query);
      const nameSet = new Set(
        esResults
          .map((item) => (item.goodsName || '').toLowerCase())
          .filter(Boolean)
      );

      const matched = products.filter((product) => {
        const name = (product.goodsName || product.title || '').toLowerCase();
        const subtitle = (product.subtitle || '').toLowerCase();
        const localHit = name.includes(query.toLowerCase()) || subtitle.includes(query.toLowerCase());
        const esHit = [...nameSet].some((esName) => name.includes(esName) || esName.includes(name));
        return localHit || esHit;
      });

      setDisplayProducts(matched.length > 0 ? matched : products.filter((product) => {
        const name = (product.goodsName || product.title || '').toLowerCase();
        return name.includes(query.toLowerCase());
      }));

      if (matched.length === 0 && esResults.length === 0) {
        message.info('未找到相关商品');
      }
    } catch (error) {
      console.error('搜索失败，回退本地过滤', error);
      const localMatched = products.filter((product) => {
        const name = (product.goodsName || product.title || '').toLowerCase();
        const subtitle = (product.subtitle || '').toLowerCase();
        return name.includes(query.toLowerCase()) || subtitle.includes(query.toLowerCase());
      });
      setDisplayProducts(localMatched);
    } finally {
      setSearching(false);
    }
  };

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    return displayProducts.slice(start, end);
  }, [displayProducts, currentPage]);

  return (
    <div className={styles.page}>
      {notifications.map((notification, index) => (
        <div
          key={notification.id}
          className={styles.orderNotification}
          style={{ top: `${80 + index * 60}px` }}
        >
          <span className={styles.notificationIcon}>🛒</span>
          <span className={styles.notificationText}>
            {notification.user} 购买了《{notification.product}》
          </span>
        </div>
      ))}

      <header className={styles.header}>
        <div className={styles.brandBlock}>
          <Text className={styles.brandTag}>小型支付商城</Text>
          <Title level={2} className={styles.brandTitle}>鲸选书城</Title>
        </div>

        <div className={styles.headerActions}>
          <Button icon={<UnorderedListOutlined />} onClick={() => navigate('/orders')}>我的订单</Button>
          <Button onClick={() => navigate('/points')}>积分中心</Button>
          <div className={styles.userInfo}>
            <Avatar size="small" icon={<UserOutlined />} />
            <span>{displayName || userId}</span>
          </div>
          <Button icon={<LogoutOutlined />} onClick={logout}>退出</Button>
        </div>
      </header>

      <div className={styles.searchBar}>
        <Input.Search
          allowClear
          size="large"
          placeholder="搜索书名 / 关键词，例如 Redis、Spring"
          enterButton={<><SearchOutlined /> 搜索</>}
          value={keyword}
          loading={searching}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={(value) => void handleSearch(value)}
        />
      </div>

      {loading ? (
        <div className={styles.skeletonGrid}>
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className={styles.productCard}>
              <Skeleton.Image active className={styles.skeletonImage} />
              <Skeleton active paragraph={{ rows: 2 }} />
            </Card>
          ))}
        </div>
      ) : displayProducts.length === 0 ? (
        <Empty description={keyword ? '没有匹配的商品，换个关键词试试' : '暂时还没有可购买的商品'} />
      ) : (
        <>
          <div className={styles.productGrid}>
            {paginatedProducts.map((product) => (
              <Card
                key={product.goodsId}
                className={styles.productCard}
                hoverable
                onClick={() => navigate(`/mall/product/${product.goodsId}`)}
                cover={
                  <div className={styles.coverWrapper}>
                    {product.badge && <span className={styles.badge}>{product.badge}</span>}
                    <img
                      src={product.coverImageUrl}
                      alt={product.title}
                      className={styles.coverImage}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = product.coverPlaceholderUrl;
                      }}
                    />
                  </div>
                }
              >
                <div className={styles.cardContent}>
                  <Text className={styles.goodsName}>{product.goodsName || product.title}</Text>
                  <Text className={styles.subtitle}>{product.subtitle}</Text>
                  <div className={styles.priceRow}>
                    <div className={styles.priceGroup}>
                      <span className={styles.priceLabel}>拼团价</span>
                      <span className={styles.payPrice}>¥{product.payPrice.toFixed(2)}</span>
                    </div>
                    <span className={styles.originPrice}>原价 ¥{product.originalPrice.toFixed(2)}</span>
                  </div>
                  <div className={styles.teamStats}>
                    <span>{product.teamStatistic.allTeamCount || 0}人开团</span>
                    <span>•</span>
                    <span>{product.teamStatistic.allTeamCompleteCount || 0}团成功</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
          {displayProducts.length > pageSize && (
            <div className={styles.paginationWrapper}>
              <Pagination
                current={currentPage}
                pageSize={pageSize}
                total={displayProducts.length}
                onChange={setCurrentPage}
                showSizeChanger={false}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MallPage;
