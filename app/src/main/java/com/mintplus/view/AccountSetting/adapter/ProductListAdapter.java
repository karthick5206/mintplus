package com.mintplus.view.AccountSetting.adapter;

import android.text.Html;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.mintplus.BuildConfig;
import com.mintplus.R;
import com.mintplus.data.network.response.ProductList;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.AccountSetting.ShowOrderDetails;
import com.squareup.picasso.Picasso;

import java.util.ArrayList;

public class ProductListAdapter extends RecyclerView.Adapter<ProductListAdapter.MyViewHolder> {

    private ArrayList<ProductList> mProductList;

    public ProductListAdapter(ArrayList<ProductList> aProductList) {
        this.mProductList = aProductList;
    }


    @NonNull
    @Override
    public ProductListAdapter.MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.product_item, parent, false);
        return new ProductListAdapter.MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull ProductListAdapter.MyViewHolder holder, int position) {

        if (!Utils.isEmpty(mProductList.get(position).productlogo)) {
            Picasso.get().load(BuildConfig.BASE_PRODIMAGE_URL+mProductList.get(position).productlogo).into(holder.mProductLogo);
        }
        if (!Utils.isEmpty(mProductList.get(position).productname)) {
            holder.mProductname.setText(mProductList.get(position).productname);
        }

        if (!Utils.isEmpty(mProductList.get(position).units)) {
            double aCouponamt= Double.parseDouble(mProductList.get(position).couponamount);
            double aUnits = Double.parseDouble(mProductList.get(position).units);
            double aIndivOffer= ShowOrderDetails.mIndivOffer;
            aIndivOffer=aCouponamt/aIndivOffer;
            if (aCouponamt>0) {
                double aIndOfferUni=aUnits * aIndivOffer;
                String aQuanStr="Quantity: " + mProductList.get(position).units+" x "+mProductList.get(position).price+" ("+"<font color='#FF0000'>"+" - "+"\u20b9"+String.format("%.2f", aIndOfferUni)+"</font>"+" )";
                holder.mQuantity.setText(Html.fromHtml(aQuanStr));
                double aPrice = Double.parseDouble(mProductList.get(position).price);
                aPrice=aPrice-aIndivOffer;
                double aTotal = aUnits * aPrice;
                holder.mCost.setText("\u20b9" +  String.format("%.02f", aTotal));

            } else {
                double aPrice = Double.parseDouble(mProductList.get(position).price);
                double aTotal = aUnits * aPrice;
                holder.mCost.setText("\u20b9" +  String.format("%.02f", aTotal));
                holder.mQuantity.setText("Quantity: " + mProductList.get(position).units+" x "+mProductList.get(position).price);
            }
        }
    }

    @Override
    public int getItemCount() {
        return mProductList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder {

        AppCompatImageView mProductLogo;
        AppCompatTextView mProductname, mQuantity, mCost;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);
            mProductLogo = itemView.findViewById(R.id.productlogo);
            mProductname = itemView.findViewById(R.id.productname);
            mQuantity = itemView.findViewById(R.id.productqty);
            mCost = itemView.findViewById(R.id.productcost);
        }

    }
}
