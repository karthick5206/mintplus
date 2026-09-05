package com.mintplus.database.dao;

import androidx.room.Dao;
import androidx.room.Delete;
import androidx.room.Insert;
import androidx.room.Query;
import androidx.room.Transaction;

import com.mintplus.data.network.response.ProductsList;

import java.util.List;

@Dao
public abstract class CartDao {

    @Query("select sum(SelectedQuantity) from products")
    public abstract int getIndivproducts();

    @Query("UPDATE products SET productofferamt=(SelectedQuantity * :aOfferAmt)")
    public abstract void UpdateIndivPro(long aOfferAmt);

    @Query("UPDATE products SET productofferamt='0'")
    public abstract void UpdateProductOffer();


    @Query("SELECT * FROM PRODUCTS where SelectedQuantity!='0'")
    public abstract List<ProductsList> getAllproducts();

    @Insert
    public abstract void InsertProducts(ProductsList aCartModel);

    @Query("SELECT COUNT(*) FROM products WHERE ProductID=:product_id")
    public abstract int getRowCount(long product_id);

    @Query("UPDATE products SET SelectedQuantity=:quantity WHERE ProductID=:product_id")
    public abstract void UpdateProducts(String quantity, long product_id);

    @Query("UPDATE products SET Favourite=:Favourite WHERE ProductID=:product_id")
    public abstract void UpdateFavProducts(String Favourite, long product_id);

    @Query("SELECT SUM(price) as total from products")
    public abstract int getCartCount();

    @Query("SELECT SUM(price) as total from products where SelectedQuantity > 0")
    public abstract int HomegetCartCount();

    @Query("SELECT SUM(DeliveryCost) as total from products")
    public abstract double getDeliveryPrice();

    @Query("SELECT COUNT(*) from products where SelectedQuantity!=0")
    public abstract int getCartItems();

    @Query("select price * SelectedQuantity from products where SelectedQuantity!=0")
    public abstract List<String> getCartItemsPrice();

    @Query("DELETE FROM PRODUCTS")
    public abstract void DeleteCartProduct();

    @Delete
    public abstract void DeleteCartProduct(ProductsList aProductList);

    @Transaction
    public void checkProductIDExist(ProductsList aCartModel) {
        if (getRowCount(aCartModel.ProductID) == 0)
            InsertProducts(aCartModel);
        else
            UpdateProducts(aCartModel.SelectedQuantity, aCartModel.ProductID);
    }

    @Query("select SelectedQuantity * (price +(price * ( select P.SGST + P.CGST+IGST as gst FROM products limit 1) /100)) as totalprice FROM products AS P")
    public abstract List<String> getTotalPrice();

    @Query("select (sum(price*SelectedQuantity) )  FROM products")
    public abstract String getSumofPrice();

    @Query("select (sum(mrp-price) )  FROM products")
    public abstract String getSumofMRPPrice();

    @Query("select ((price *(sum(SGST+CGST+IGST)))/100) * SelectedQuantity as total  from products GROUP by ProductID")
    public abstract List<String> getSumofGST();

    @Transaction
    public float GetSumofGST() {
        float aValue = 0;
        for (int a = 0; a < getSumofGST().size(); a++) {
            aValue = aValue + Float.parseFloat(getSumofGST().get(a));
        }
        return aValue;
    }

    @Transaction
    public float getTotalProductPrice() {
        float aTotal = 0;
        for (int a = 0; a < getCartItemsPrice().size(); a++) {
            aTotal = aTotal + Float.parseFloat(getCartItemsPrice().get(a));
        }
        return aTotal;
    }

    @Transaction
    public float getCartvalue() {
        float aTotal = 0;
        for (int a = 0; a < getTotalPrice().size(); a++) {
            aTotal = aTotal + Float.parseFloat(getTotalPrice().get(a));
        }
        return aTotal;
    }
}
