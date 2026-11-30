import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Empty, ErrorMessage, Spinner } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'
import ProductCard from '@/components/products/ProductCard'
import { useStore } from '@/hooks/useStore'
import { getProductsById } from '@/services/store'

export default function Wishlist() {
  const { wishlist, toggleWish } = useStore()
  const products = useQuery({ queryKey: ['wishlist-products', wishlist], queryFn: () => getProductsById(wishlist), enabled: wishlist.length > 0 })

  return <section className="shell page">
    <Seo title="Wishlist" privatePage />
    <div className="page-intro"><h1>Wishlist<span>.</span></h1></div>
    {!wishlist.length ? <Empty title="Your wishlist is empty"><Link to="/shop" className="button primary">Explore the store</Link></Empty>
      : products.isPending ? <Spinner />
      : products.isError ? <ErrorMessage error={products.error} retry={() => void products.refetch()} />
      : <>
        {wishlist.filter(id => !products.data.some(product => product.id === id)).map(id =>
          <button key={id} className="button subtle" type="button" onClick={() => toggleWish(id)}>Remove unavailable product</button>)}
        <div className="product-grid">{products.data.map(product => <ProductCard key={product.id} product={product} />)}</div>
      </>}
  </section>
}
