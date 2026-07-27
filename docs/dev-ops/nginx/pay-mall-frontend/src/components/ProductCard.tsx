import React from 'react';
import { Card, Typography, Button } from 'antd';
import { ShoppingCartOutlined } from '@ant-design/icons';
import { Product } from '@/types';
import styles from './ProductCard.module.less';

const { Title, Text } = Typography;

interface ProductCardProps {
  product: Product;
  loading?: boolean;
  onBuy: (product: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, loading, onBuy }) => {
  return (
    <Card className={styles.card} hoverable cover={
      <div className={styles.imageContainer}>
        <img
          src={product.image || 'https://gw.alipayobjects.com/zos/rmsportal/JiqGstEfoWAOHiTxclqi.png'}
          alt={product.name}
          className={styles.image}
        />
      </div>
    }>
      <Title level={5} className={styles.name}>{product.name}</Title>
      {product.description && (
        <Text type="secondary" className={styles.description}>{product.description}</Text>
      )}
      <div className={styles.priceRow}>
        <Text className={styles.price}>¥{product.price.toFixed(2)}</Text>
        <Button
          type="primary"
          icon={<ShoppingCartOutlined />}
          loading={loading}
          onClick={() => onBuy(product)}
          className={styles.buyBtn}
        >
          立即下单
        </Button>
      </div>
    </Card>
  );
};

export default ProductCard;
