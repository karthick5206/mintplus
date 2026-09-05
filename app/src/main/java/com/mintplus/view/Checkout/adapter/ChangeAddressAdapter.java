package com.mintplus.view.Checkout.adapter;

import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.mintplus.R;
import com.mintplus.data.network.response.AddressList;
import com.mintplus.di.listeners.onCategoryClick;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.view.AccountSetting.adapter.ShippingAddressAdapter;

import org.apache.commons.text.WordUtils;

import java.util.ArrayList;
import java.util.List;

public class ChangeAddressAdapter extends RecyclerView.Adapter<ChangeAddressAdapter.MyViewHolder> {

    private List<AddressList> mCustomerAddressList = new ArrayList<>();
    private onCategoryClick mOnclick;


    public ChangeAddressAdapter(List<AddressList> aCustomerAddressList, onCategoryClick aOnclick) {
        this.mCustomerAddressList = aCustomerAddressList;
        this.mOnclick = aOnclick;
    }

    @NonNull
    @Override
    public ChangeAddressAdapter.MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        return new ChangeAddressAdapter.MyViewHolder(LayoutInflater.from(parent.getContext()).inflate(R.layout.changeaadresslist_item, parent, false));
    }

    @Override
    public void onBindViewHolder(@NonNull ChangeAddressAdapter.MyViewHolder holder, int position) {

        if (!TextUtils.isEmpty(mCustomerAddressList.get(position).houseno)) {
            String aFAddress = mCustomerAddressList.get(position).houseno + " " + mCustomerAddressList.get(position).address + "\n" + mCustomerAddressList.get(position).city + ", " +
                    mCustomerAddressList.get(position).state + " " +
                    mCustomerAddressList.get(position).pincode + " " + mCustomerAddressList.get(position).country;
            if (aFAddress.startsWith(",")) {
                aFAddress = aFAddress.replaceFirst(",", "");
            }
            aFAddress = aFAddress.replace(",,", ",");
            holder.mAddressdetail.setText(aFAddress);
        } else {
            String aFullAddress = mCustomerAddressList.get(position).address + "\n" + mCustomerAddressList.get(position).city + ", " +
                    mCustomerAddressList.get(position).state + " " +
                    mCustomerAddressList.get(position).pincode + " " + mCustomerAddressList.get(position).country;
            if (aFullAddress.startsWith(",")) {
                aFullAddress = aFullAddress.replaceFirst(",", "");
            }
            aFullAddress = aFullAddress.replace(",,", ",");
            holder.mAddressdetail.setText(aFullAddress);
        }


        String aAdType = mCustomerAddressList.get(position).addresstype.trim();
        holder.mAddressTypeLabel.setText(WordUtils.capitalize(aAdType));

        if (mCustomerAddressList.get(position).addresstype.equalsIgnoreCase("Home"))
            Glide.with(holder.mAddressTypeIcon).load(R.drawable.ic_homeaddress).into(holder.mAddressTypeIcon);
        else if (mCustomerAddressList.get(position).addresstype.equalsIgnoreCase("Office"))
            Glide.with(holder.mAddressTypeIcon).load(R.drawable.ic_officeaddress).into(holder.mAddressTypeIcon);
        else
            Glide.with(holder.mAddressTypeIcon).load(R.drawable.ic_locationaddress).into(holder.mAddressTypeIcon);

    }

    class MyViewHolder extends RecyclerView.ViewHolder implements View.OnClickListener {

        AppCompatImageView mAddressTypeIcon;
        AppCompatTextView mAddressTypeLabel,mAddressdetail;
        RelativeLayout mParentLayout;

        MyViewHolder(View view) {
            super(view);
            mAddressTypeIcon = view.findViewById(R.id.addressicon);
            mAddressTypeLabel = view.findViewById(R.id.addresstype);
            mAddressdetail = view.findViewById(R.id.address);
            mParentLayout = view.findViewById(R.id.parentlayout);
            mParentLayout.setOnClickListener(this);
        }

        @Override
        public void onClick(View v) {
            mOnclick.onCategoryClick(getAdapterPosition());
        }
    }

    @Override
    public int getItemCount() {
        return mCustomerAddressList.size();
    }
}
