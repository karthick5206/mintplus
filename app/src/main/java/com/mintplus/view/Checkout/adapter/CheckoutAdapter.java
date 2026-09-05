package com.mintplus.view.Checkout.adapter;

import android.graphics.Paint;
import android.text.Html;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.mintplus.BuildConfig;
import com.mintplus.R;
import com.mintplus.data.network.response.ProductsList;
import com.mintplus.database.MintDatabase;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.Utils;

import java.util.ArrayList;
import java.util.List;

import de.hdodenhof.circleimageview.CircleImageView;

public class CheckoutAdapter extends RecyclerView.Adapter<CheckoutAdapter.MyViewHolder> {

    private List<ProductsList> mCartListList = new ArrayList<>();

    public CheckoutAdapter(List<ProductsList> aCartListList) {
        this.mCartListList = aCartListList;
    }

    @NonNull
    @Override
    public CheckoutAdapter.MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.checkoutproduct_item, parent, false);
        return new CheckoutAdapter.MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull CheckoutAdapter.MyViewHolder holder, int position) {
        if (!Utils.isEmpty(mCartListList.get(position).productlogo)) {
            Glide.with(holder.mProductLogo.getContext()).load(BuildConfig.BASE_PRODIMAGE_URL+mCartListList.get(position).productlogo).into(holder.mProductLogo);
        }
        if (!Utils.isEmpty(mCartListList.get(position).productname)) {
            String aUnits="<b>"+mCartListList.get(position).Units+"</b>";
            holder.mProductName.setText(Html.fromHtml(mCartListList.get(position).productname+" - "+aUnits));
        }
        if (!Utils.isEmpty(mCartListList.get(position).CategoryName)) {
            holder.mProductCategory.setText(mCartListList.get(position).CategoryName);
        }

        holder.mProductQuantity.setText("Quantity: "+mCartListList.get(position).SelectedQuantity);

      /*  if (PreferenceManager.getPrefInstance(holder.mProductPrice.getContext()).getShopConfigData().ShowGst==0) {
            double aAmount= Double.parseDouble(mCartListList.get(position).price);
            double aQuantity= Double.parseDouble(mCartListList.get(position).SelectedQuantity);
            aAmount=aAmount * aQuantity;
            holder.mProductPrice.setText("\u20b9" +String.format("%.02f", aAmount));
        } else {
            float aTotalGST = Float.parseFloat(mCartListList.get(position).CGST) + Float.parseFloat(mCartListList.get(position).SGST);
            aTotalGST = aTotalGST * Float.parseFloat(mCartListList.get(position).price) / 100;
            aTotalGST = aTotalGST + Float.parseFloat(mCartListList.get(position).price);
            aTotalGST = aTotalGST * Float.parseFloat(mCartListList.get(position).SelectedQuantity);
            double aAmount=aTotalGST;
            holder.mProductPrice.setText("\u20b9" +String.format("%.02f", aAmount));
        }*/

        if (PreferenceManager.getPrefInstance(holder.mProductPrice.getContext()).getShopConfigData().ShowGst==0) {
            double aAmount= Double.parseDouble(mCartListList.get(position).price);
            double aQuantity= Double.parseDouble(mCartListList.get(position).SelectedQuantity);
            aAmount=aAmount * aQuantity;
            holder.mProductPrice.setText("\u20b9" +String.format("%.02f", aAmount));
            holder.mProductPrice.setPaintFlags(holder.mProductPrice.getPaintFlags() | Paint.STRIKE_THRU_TEXT_FLAG);


            double aOfferamt= Double.parseDouble(mCartListList.get(position).productofferamt);
            aAmount=aAmount-aOfferamt;
            holder.mProductOfferPrice.setText("\u20b9" +String.format("%.02f", aAmount));

        } else {
            double aIndivual = MintDatabase.getInstance(holder.itemView.getContext()).mCartDao().getIndivproducts();
            double aDiscount = AppConstants.mOfferAmount;
            double aOfferamt= aDiscount / aIndivual;
            if (aOfferamt >0) {
                double aProdPrice= Double.parseDouble(mCartListList.get(position).price);
                aProdPrice=aProdPrice-aOfferamt;

                double aQuantity= Double.parseDouble(mCartListList.get(position).SelectedQuantity);
                double aTotalGST = Double.parseDouble(mCartListList.get(position).CGST) + Double.parseDouble(mCartListList.get(position).SGST);
                aTotalGST = aTotalGST * aProdPrice;
                aTotalGST=aTotalGST/100;
                aProdPrice = aTotalGST + aProdPrice;
                if (aQuantity >0) {
                    aProdPrice= (float) (aProdPrice * aQuantity);
                }
                if (TextUtils.isEmpty(mCartListList.get(position).mrp)) {
                    holder.mProductPrice.setVisibility(View.GONE);
                    holder.mProductOfferPrice.setText("\u20b9" +String.format("%.02f", aProdPrice));
                } else{
                    double aPrice= Double.parseDouble(mCartListList.get(position).mrp);
                    aPrice=aPrice * aQuantity;
                    holder.mProductPrice.setText("\u20b9" +String.format("%.02f",aPrice));
                    holder.mProductPrice.setPaintFlags(holder.mProductPrice.getPaintFlags() | Paint.STRIKE_THRU_TEXT_FLAG);
                    holder.mProductOfferPrice.setText("\u20b9" +String.format("%.02f", aProdPrice));
                }

            } else {
                double aProdPrice= Double.parseDouble(mCartListList.get(position).price);
                double aQuantity= Double.parseDouble(mCartListList.get(position).SelectedQuantity);
                float aTotalGST = Float.parseFloat(mCartListList.get(position).CGST) + Float.parseFloat(mCartListList.get(position).SGST);
                aTotalGST = aTotalGST * Float.parseFloat(mCartListList.get(position).price) / 100;
                aProdPrice = aTotalGST + aProdPrice;
                if (aQuantity >0) {
                    aProdPrice= (float) (aProdPrice * aQuantity);
                }
                holder.mProductPrice.setText("\u20b9" +String.format("%.02f", aProdPrice));
                holder.mProductOfferPrice.setVisibility(View.GONE);
            }


           /* double aAmounts= Double.parseDouble(mCartListList.get(position).price);
            double aQuantity= Double.parseDouble(mCartListList.get(position).SelectedQuantity);
            aAmounts=aAmounts * aQuantity;
            holder.mProductPrice.setText("\u20b9" +String.format("%.02f", aAmounts));
            holder.mProductPrice.setPaintFlags(holder.mProductPrice.getPaintFlags() | Paint.STRIKE_THRU_TEXT_FLAG);

            float aTotalGST = Float.parseFloat(mCartListList.get(position).CGST) + Float.parseFloat(mCartListList.get(position).SGST);
            aTotalGST = aTotalGST * Float.parseFloat(mCartListList.get(position).price) / 100;
            aTotalGST = aTotalGST + Float.parseFloat(mCartListList.get(position).price);
            aTotalGST = aTotalGST * Float.parseFloat(mCartListList.get(position).SelectedQuantity);
            double aAmount=aTotalGST;
            double aOfferamt= Double.parseDouble(mCartListList.get(position).productofferamt);
            aAmount=aAmounts-aOfferamt;
            holder.mProductOfferPrice.setText("\u20b9" +String.format("%.02f", aAmount));*/

        }


    }

    @Override
    public int getItemCount() {
        return mCartListList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder  {

        AppCompatImageView mProductLogo;
        AppCompatTextView mProductName,mProductCategory,mProductPrice,mProductQuantity,mProductOfferPrice;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);
           mProductLogo=itemView.findViewById(R.id.productlogo);
           mProductName=itemView.findViewById(R.id.productname);
            mProductCategory=itemView.findViewById(R.id.productcategory);
            mProductPrice=itemView.findViewById(R.id.productprice);
            mProductQuantity=itemView.findViewById(R.id.productquantity);
            mProductOfferPrice=itemView.findViewById(R.id.productofferprice);
        }

    }
}
