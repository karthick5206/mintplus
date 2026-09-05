package com.mintplus.view.Checkout.adapter;

import android.text.Html;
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

public class CartListAdapter extends RecyclerView.Adapter<CartListAdapter.MyViewHolder> {


    private List<ProductsList> mCartListList = new ArrayList<>();
    private onTopsellingClick monCartClick;

    public CartListAdapter(List<ProductsList> aCartListList, onTopsellingClick aonCartClick) {
        this.mCartListList = aCartListList;
        this.monCartClick = aonCartClick;
    }

    @NonNull
    @Override
    public MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.cart_item, parent, false);
        return new CartListAdapter.MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull MyViewHolder holder, int position) {
        if (!Utils.isEmpty(mCartListList.get(position).productlogo)) {
            Glide.with(holder.mProductLogo.getContext()).load(BuildConfig.BASE_PRODIMAGE_URL + mCartListList.get(position).productlogo).into(holder.mProductLogo);
        }
        if (!Utils.isEmpty(mCartListList.get(position).productname)) {
            String aUnits = "<b>" + mCartListList.get(position).Units + "</b>";
            holder.mProductName.setText(Html.fromHtml(mCartListList.get(position).productname + " - " + aUnits));
        }
        if (!Utils.isEmpty(mCartListList.get(position).CategoryName)) {
            holder.mProductCategory.setText(mCartListList.get(position).CategoryName);
        }
        if (!Utils.isEmpty(mCartListList.get(position).price)) {
            holder.mPrice.setText("Price: " + mCartListList.get(position).price);
        }
        if (PreferenceManager.getPrefInstance(holder.mGST.getContext()).getShopConfigData().ShowGst == 0) {
            holder.mGST.setVisibility(View.GONE);
            float aTotalQuan = Float.parseFloat(mCartListList.get(position).SelectedQuantity);
            float aTotalPrice = Float.parseFloat(mCartListList.get(position).price);
            aTotalPrice = aTotalPrice * aTotalQuan;
            holder.mTotalPrice.setText("Total Price: " + String.format("%.02f", aTotalPrice));
        } else {
            if (Utils.isEmpty(mCartListList.get(position).CGST) && Utils.isEmpty(mCartListList.get(position).SGST) && Utils.isEmpty(mCartListList.get(position).IGST)) {
                holder.mGST.setVisibility(View.INVISIBLE);
            } else if (!Utils.isEmpty(mCartListList.get(position).CGST) && !Utils.isEmpty(mCartListList.get(position).SGST) && !Utils.isEmpty(mCartListList.get(position).IGST)) {
                if (mCartListList.get(position).CGST.equalsIgnoreCase("0") && mCartListList.get(position).SGST.equalsIgnoreCase("0") && mCartListList.get(position).IGST.equalsIgnoreCase("0")) {
                    holder.mGST.setVisibility(View.INVISIBLE);
                } else {
                    if (mCartListList.get(position).IGST.equalsIgnoreCase("0"))
                        holder.mGST.setText("CGST: " + mCartListList.get(position).CGST + " " + "SGST: " + mCartListList.get(position).SGST);
                    else
                        holder.mGST.setText("CGST: " + mCartListList.get(position).CGST + " " + "SGST: " + mCartListList.get(position).SGST + " " + "IGST: " + mCartListList.get(position).IGST);
                }

            } else if (!Utils.isEmpty(mCartListList.get(position).IGST)) {
                if (mCartListList.get(position).IGST.equalsIgnoreCase("0"))
                    holder.mGST.setText("CGST: " + mCartListList.get(position).CGST + " " + "SGST: " + mCartListList.get(position).SGST);
                else
                    holder.mGST.setText("CGST: " + mCartListList.get(position).CGST + " " + "SGST: " + mCartListList.get(position).SGST + " " + "IGST: " + mCartListList.get(position).IGST);

            } else
                holder.mGST.setText("CGST: " + mCartListList.get(position).CGST + " " + "SGST: " + mCartListList.get(position).SGST);

            if (AppConstants.isOfferApplied) {
                double aIndivual = MintDatabase.getInstance(holder.itemView.getContext()).mCartDao().getIndivproducts();
                double aDiscount = AppConstants.mOfferAmount;
                double aDisIndi = aDiscount / aIndivual;
                float aTotalGST = Float.parseFloat(mCartListList.get(position).CGST) + Float.parseFloat(mCartListList.get(position).SGST) + Float.parseFloat(mCartListList.get(position).IGST);
                float aPrice = Float.parseFloat(mCartListList.get(position).price);
                aPrice = (float) (aPrice - aDisIndi);
                double aGstCal = aPrice * aTotalGST;
                aGstCal = aGstCal / 100;
               // AppConstants.mGSTAmount.add(String.valueOf(aGstCal));
                aPrice = (float) (aPrice + aGstCal);
                aPrice = aPrice * Float.parseFloat(mCartListList.get(position).SelectedQuantity);

                holder.mTotalPrice.setText("Total Price: " + String.format("%.02f", aPrice));
            } else {
                float aTotalGST = Float.parseFloat(mCartListList.get(position).CGST) + Float.parseFloat(mCartListList.get(position).SGST) + Float.parseFloat(mCartListList.get(position).IGST);
                aTotalGST = aTotalGST * Float.parseFloat(mCartListList.get(position).price) / 100;
                aTotalGST = aTotalGST + Float.parseFloat(mCartListList.get(position).price);
                aTotalGST = aTotalGST * Float.parseFloat(mCartListList.get(position).SelectedQuantity);
                holder.mTotalPrice.setText("Total Price: " + String.format("%.02f", aTotalGST));
            }
        }


        if (!Utils.isEmpty(mCartListList.get(position).SelectedQuantity)) {
            holder.mAddQuantity.setText(mCartListList.get(position).SelectedQuantity);
        } else {
            holder.mAddQuantity.setText("0");
        }


    }

    @Override
    public int getItemCount() {
        return mCartListList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder implements View.OnClickListener {

        CircleImageView mProductLogo;
        AppCompatImageView mDeleteIcon, mMinus, mPlus;
        AppCompatTextView mProductName, mProductCategory, mPrice, mGST, mTotalPrice, mAddQuantity;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);
            mMinus = itemView.findViewById(R.id.ivMinus);
            mPlus = itemView.findViewById(R.id.ivPlus);
            mAddQuantity = itemView.findViewById(R.id.tvQty);
            mProductLogo = itemView.findViewById(R.id.productlogo);
            mProductName = itemView.findViewById(R.id.productname);
            mProductCategory = itemView.findViewById(R.id.productcategory);
            mPrice = itemView.findViewById(R.id.price);
            mGST = itemView.findViewById(R.id.cgstsgst);
            mTotalPrice = itemView.findViewById(R.id.totalprice);
            mDeleteIcon = itemView.findViewById(R.id.deleteitem);
            mDeleteIcon.setOnClickListener(this);
            mPlus.setOnClickListener(this);
            mMinus.setOnClickListener(this);
        }

        @Override
        public void onClick(View v) {
            if (v.getId() == R.id.deleteitem) {
                monCartClick.onTopsellingClick(getAdapterPosition(), 1, 0);
            } else if (v.getId() == R.id.ivPlus) {
                monCartClick.onTopsellingClick(getAdapterPosition(), 2, 1);
            } else if (v.getId() == R.id.ivMinus) {
                monCartClick.onTopsellingClick(getAdapterPosition(), 3, 1);
            }
        }
    }
}
